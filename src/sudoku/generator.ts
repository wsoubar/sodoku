import type { Board, Difficulty, Puzzle } from '../types';
import { candidates } from './rules';
import { shuffle, solve } from './solver';
export function generateSolution(): Board { return solve(Array(81).fill(0), 1, true).solution!; }
// Heuristic of initial candidate ambiguity plus branching of an MRV backtracking solver.
export function complexity(board: Board) { const empty = board.flatMap((v, i) => v ? [] : [i]); return empty.length ? empty.reduce((sum, i) => sum + candidates(board, i).length ** 2, 0) / empty.length + solve(board, 1).guesses * 3 : 0; }
export function classify(score: number): Difficulty { return score <= 4.5 ? 'easy' : score <= 9 ? 'medium' : 'hard'; }
export function generatePuzzle(difficulty: Difficulty): Puzzle {
    for (let attempt = 0; attempt < 40; attempt++) {
        const solution = generateSolution();
        const initial = [...solution];
        let match: Puzzle | null = null;
        for (const i of shuffle(Array.from({ length: 81 }, (_, j) => j))) {
            const value = initial[i];
            initial[i] = 0;
            if (solve(initial).count !== 1) {
                initial[i] = value;
                continue;
            }
            const holes = initial.filter(n => !n).length;
            if (holes < 30)
                continue;
            const score = complexity(initial);
            if (classify(score) === difficulty) {
                match = { initial: [...initial], solution, difficulty, score };
                if (holes >= ({ easy: 36, medium: 44, hard: 52 }[difficulty]))
                    return match;
            }
            if (difficulty === 'easy' && score > 4.5)
                break;
        }
        if (match)
            return match;
    }
    throw new Error('Não foi possível gerar este nível. Tente novamente.');
}
