import type { Product } from '../catalog/catalog.types.js';

export const INSULATION_LEVELS = ['poor', 'average', 'good'] as const;
export type InsulationLevel = (typeof INSULATION_LEVELS)[number];
export const OUTER_WALL_COUNTS = [1, 2, 3] as const;
export type OuterWallCount = (typeof OUTER_WALL_COUNTS)[number];
export const HEATING_SYSTEMS = ['central', 'autonomous'] as const;
export type HeatingSystem = (typeof HEATING_SYSTEMS)[number];
export const DELTA_T_VALUES = [30, 50, 70] as const;
export type DeltaT = (typeof DELTA_T_VALUES)[number];

export interface CalculatorInput {
  areaSqm: number;
  ceilingHeightM?: number;
  insulation?: InsulationLevel;
  outerWalls?: OuterWallCount;
  heatingSystem?: HeatingSystem;
  deltaT?: DeltaT;
}

export interface RadiatorRecommendation {
  product: Product;
  recommendedQuantity: number;
  unitHeatOutputW: number;
  totalHeatOutputW: number;
  estimatedPriceUah: number;
  warnings: string[];
}

export interface CalculatorResult {
  requiredHeatW: number;
  deltaT: DeltaT;
  recommendations: RadiatorRecommendation[];
}
