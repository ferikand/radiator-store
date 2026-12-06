import { Router } from 'express';

import type {
  InsulationLevel,
  OuterWallCount,
  HeatingSystem,
  DeltaT,
  CalculatorInput,
} from './calculator.types.js';
import {
  INSULATION_LEVELS,
  OUTER_WALL_COUNTS,
  HEATING_SYSTEMS,
  DELTA_T_VALUES,
} from './calculator.types.js';
import { recommendRadiators } from './calculator.service.js';

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isInsulationLevel(value: unknown): value is InsulationLevel {
  return typeof value === 'string' && (INSULATION_LEVELS as readonly string[]).includes(value);
}

function isOuterWallCount(value: unknown): value is OuterWallCount {
  return typeof value === 'number' && (OUTER_WALL_COUNTS as readonly number[]).includes(value);
}

function isHeatingSystem(value: unknown): value is HeatingSystem {
  return typeof value === 'string' && (HEATING_SYSTEMS as readonly string[]).includes(value);
}

function isDeltaT(value: unknown): value is DeltaT {
  return typeof value === 'number' && (DELTA_T_VALUES as readonly number[]).includes(value);
}

function validateOptional<T>(
  value: unknown,
  guard: (v: unknown) => v is T,
  assign: (v: T) => void,
): boolean {
  if (value === undefined) return true;
  if (!guard(value)) return false;
  assign(value);
  return true;
}

export const calculatorRouter = Router();

calculatorRouter.post('/recommend', async (req, res) => {
  if (typeof req.body !== 'object' || req.body === null || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Invalid request body' });
  }

  const body = req.body as Record<string, unknown>;

  if (!isPositiveNumber(body.areaSqm)) {
    return res.status(400).json({ error: 'Invalid value' });
  }

  const input: CalculatorInput = { areaSqm: body.areaSqm };

  if (!validateOptional(body.ceilingHeightM, isPositiveNumber, (v) => (input.ceilingHeightM = v))) {
    return res.status(400).json({ error: 'Invalid height' });
  }

  if (!validateOptional(body.insulation, isInsulationLevel, (v) => (input.insulation = v))) {
    return res.status(400).json({ error: 'Invalid insulation' });
  }

  if (!validateOptional(body.outerWalls, isOuterWallCount, (v) => (input.outerWalls = v))) {
    return res.status(400).json({ error: 'Invalid outer wall count' });
  }

  if (!validateOptional(body.heatingSystem, isHeatingSystem, (v) => (input.heatingSystem = v))) {
    return res.status(400).json({ error: 'Invalid heating system' });
  }

  if (!validateOptional(body.deltaT, isDeltaT, (v) => (input.deltaT = v))) {
    return res.status(400).json({ error: 'Invalid delta T' });
  }

  const recommendation = await recommendRadiators(input);

  return res.status(200).json(recommendation);
});
