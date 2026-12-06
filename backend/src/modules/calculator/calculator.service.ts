import type {
  CalculatorInput,
  CalculatorResult,
  InsulationLevel,
  OuterWallCount,
  DeltaT,
  RadiatorRecommendation,
} from './calculator.types.js';
import type { Product } from '../catalog/catalog.types.js';
import { getProducts } from '../catalog/catalog.service.js';

const BASE_W_PER_SQM = 100;
const STANDARD_CEILING_M = 2.75;
const INSULATION_FACTORS: Record<InsulationLevel, number> = {
  poor: 1.25,
  average: 1,
  good: 0.8,
};
const OUTER_WALL_FACTORS: Record<OuterWallCount, number> = {
  1: 1,
  2: 1.2,
  3: 1.3,
};
const EN442_EXPONENT = 1.3;
const NOMINAL_DELTA_T_PRIORITY: readonly DeltaT[] = [50, 70, 30];

export function calculateRequiredHeatW(input: CalculatorInput): number {
  const area = input.areaSqm;
  const insulation = input.insulation ?? 'average';
  const ceiling = input.ceilingHeightM ?? STANDARD_CEILING_M;
  const outerWalls = input.outerWalls ?? 1;
  return Math.round(
    ((BASE_W_PER_SQM * area * ceiling) / STANDARD_CEILING_M) *
      INSULATION_FACTORS[insulation] *
      OUTER_WALL_FACTORS[outerWalls],
  );
}

export function adjustHeatOutputW(
  nominalW: number,
  nominalT: DeltaT,
  targetDeltaT: DeltaT,
): number {
  return Math.round(nominalW * (targetDeltaT / nominalT) ** EN442_EXPONENT);
}

export function getProductUnitHeatW(product: Product, targetDeltaT: DeltaT): number | null {
  const specs = product.specs;
  const exact = specs[`heatOutputDt${targetDeltaT}W`];
  if (typeof exact === 'number') {
    return Math.round(exact);
  }

  for (const nominalT of NOMINAL_DELTA_T_PRIORITY) {
    const nominal = specs[`heatOutputDt${nominalT}W`];
    if (typeof nominal === 'number') {
      return adjustHeatOutputW(nominal, nominalT, targetDeltaT);
    }
  }

  return null;
}

export async function recommendRadiators(input: CalculatorInput): Promise<CalculatorResult> {
  const paginatedProducts = await getProducts({ limit: 50 });

  const products = paginatedProducts.items;
  const radiatorRecommendation: RadiatorRecommendation[] = [];
  const requiredHeatW = calculateRequiredHeatW(input);
  const deltaT = input.deltaT ?? 50;

  for (const product of products) {
    if (input.heatingSystem === 'central' && product.category === 'aluminum') continue;

    const unitHeat = getProductUnitHeatW(product, deltaT);

    if (!unitHeat) continue;

    const recommendedQuantity = Math.ceil(requiredHeatW / unitHeat);

    const warnings: string[] = [];

    if (product.specs['includesMountingKit'] === false)
      warnings.push('Mounting kit is sold separately');

    if (product.sellingRules.unitType === 'section' && recommendedQuantity >= 12)
      warnings.push('12 or more sections require 4 mounting brackets (standard kit includes 3)');

    if (input.heatingSystem === 'central' && product.category === 'steel-panel')
      warnings.push(
        'Suitable for central heating only in closed systems with working pressure up to 10 bar',
      );

    radiatorRecommendation.push({
      product,
      recommendedQuantity,
      unitHeatOutputW: unitHeat,
      totalHeatOutputW: unitHeat * recommendedQuantity,
      estimatedPriceUah: product.retailPriceUah * recommendedQuantity,
      warnings: warnings,
    });
  }

  return {
    requiredHeatW: requiredHeatW,
    deltaT: deltaT,
    recommendations: radiatorRecommendation,
  };
}
