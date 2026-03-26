import { useCallback, useRef, useState } from "react";
import type { Difficulty, Grid, PuzzleWorkerResult, PuzzleWorkerError } from "../types";
import { generatePuzzle } from "../engine/generator";
import { seededRandom } from "../engine/seed";

interface UsePuzzleWorkerReturn {
  generating: boolean;
  generate: (
    difficulty: Difficulty,
    seed?: string
  ) => Promise<{ puzzle: Grid; solution: Grid }>;
  cancel: () => void;
}

export function usePuzzleWorker(): UsePuzzleWorkerReturn {
  const [generating, setGenerating] = useState(false);
  const workerRef = useRef<Worker | null>(null);

  const cancel = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setGenerating(false);
  }, []);

  const generate = useCallback(
    (
      difficulty: Difficulty,
      seed?: string
    ): Promise<{ puzzle: Grid; solution: Grid }> => {
      cancel();
      setGenerating(true);

      return new Promise((resolve, reject) => {
        try {
          // Try Web Worker first
          const worker = new Worker(
            new URL("../engine/worker.ts", import.meta.url),
            { type: "module" }
          );
          workerRef.current = worker;

          const timeout = setTimeout(() => {
            worker.terminate();
            // Fallback to main thread
            try {
              const random = seed ? seededRandom(seed) : () => Math.random();
              const result = generatePuzzle(difficulty, random);
              setGenerating(false);
              resolve(result);
            } catch (err) {
              setGenerating(false);
              reject(err);
            }
          }, 15000);

          worker.onmessage = (e: MessageEvent<PuzzleWorkerResult | PuzzleWorkerError>) => {
            clearTimeout(timeout);
            worker.terminate();
            workerRef.current = null;
            setGenerating(false);

            if (e.data.type === "result") {
              resolve({
                puzzle: e.data.puzzle,
                solution: e.data.solution,
              });
            } else {
              reject(new Error(e.data.message));
            }
          };

          worker.onerror = () => {
            clearTimeout(timeout);
            worker.terminate();
            workerRef.current = null;
            // Fallback to main thread
            try {
              const random = seed ? seededRandom(seed) : () => Math.random();
              const result = generatePuzzle(difficulty, random);
              setGenerating(false);
              resolve(result);
            } catch (err) {
              setGenerating(false);
              reject(err);
            }
          };

          worker.postMessage({ type: "generate", difficulty, seed });
        } catch {
          // Workers not supported, use main thread
          try {
            const random = seed ? seededRandom(seed) : () => Math.random();
            const result = generatePuzzle(difficulty, random);
            setGenerating(false);
            resolve(result);
          } catch (err) {
            setGenerating(false);
            reject(err);
          }
        }
      });
    },
    [cancel]
  );

  return { generating, generate, cancel };
}
