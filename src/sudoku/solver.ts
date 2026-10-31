import type { Board } from '../types';
import { candidates, conflicts } from './rules';
export function solve(input: Board, limit = 2, random = false) {
    const board = [...input];
    let count = 0;
    let solution: Board | null = null;
    let guesses = 0;
    if (board.length !== 81 || board.some(n => !Number.isInteger(n) || n < 0 || n > 9) || conflicts(board).size)
        return { count, solution, guesses };
    function visit() {
        if (count >= limit)
            return;
        let index = -1;
        let options: number[] = [];
        for (let i = 0; i < 81; i++)
            if (!board[i]) {
                const c = candidates(board, i);
                if (!c.length)
                    return;
                if (index === -1 || c.length < options.length) {
                    index = i;
                    options = c;
                }
                if (c.length === 1)
                    break;
            }
        if (index === -1) {
            count++;
            solution ??= [...board];
            return;
        }
        if (options.length > 1)
            guesses++;
        if (random)
            options = shuffle(options);
        for (const n of options) {
            board[index] = n;
            visit();
            board[index] = 0;
            if (count >= limit)
                break;
        }
    }
    visit();
    return { count, solution, guesses };
}
export function shuffle<T>(items: T[]): T[] { const copy = [...items]; for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
} return copy; }
