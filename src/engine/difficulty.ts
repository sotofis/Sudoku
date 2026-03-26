import type { Difficulty } from "../types";
import type { SolveTechnique } from "./solver";

interface DifficultyConfig {
  minGivens: number;
  maxGivens: number;
  maxTechnique: SolveTechnique;
}

export const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  easy: { minGivens: 35, maxGivens: 40, maxTechnique: "naked_single" },
  medium: { minGivens: 30, maxGivens: 35, maxTechnique: "hidden_single" },
  hard: { minGivens: 25, maxGivens: 30, maxTechnique: "pointing_pair" },
  expert: { minGivens: 22, maxGivens: 27, maxTechnique: "box_line_reduction" },
  evil: { minGivens: 20, maxGivens: 25, maxTechnique: "backtracking" },
};

/**
 * Determine the difficulty of a puzzle based on which techniques are needed.
 */
export function gradeDifficulty(techniquesUsed: Set<SolveTechnique>): Difficulty {
  if (
    techniquesUsed.has("x_wing") ||
    techniquesUsed.has("swordfish") ||
    techniquesUsed.has("backtracking")
  ) {
    return "evil";
  }
  if (
    techniquesUsed.has("naked_triple") ||
    techniquesUsed.has("hidden_triple") ||
    techniquesUsed.has("box_line_reduction")
  ) {
    return "expert";
  }
  if (
    techniquesUsed.has("naked_pair") ||
    techniquesUsed.has("hidden_pair") ||
    techniquesUsed.has("pointing_pair")
  ) {
    return "hard";
  }
  if (techniquesUsed.has("hidden_single")) {
    return "medium";
  }
  return "easy";
}
