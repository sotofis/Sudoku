import type { PuzzleWorkerMessage, PuzzleWorkerResult, PuzzleWorkerError } from "../types";
import { generatePuzzle } from "./generator";
import { seededRandom } from "./seed";

self.onmessage = (e: MessageEvent<PuzzleWorkerMessage>) => {
  const { difficulty, seed } = e.data;

  try {
    const random = seed ? seededRandom(seed) : () => Math.random();
    const { puzzle, solution } = generatePuzzle(difficulty, random);

    const result: PuzzleWorkerResult = {
      type: "result",
      puzzle,
      solution,
      difficulty,
    };
    self.postMessage(result);
  } catch (err) {
    const error: PuzzleWorkerError = {
      type: "error",
      message: err instanceof Error ? err.message : "Unknown error",
    };
    self.postMessage(error);
  }
};
