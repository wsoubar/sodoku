import type { Board } from '../types';
export const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export function peers(a: number, b: number) { return a !== b && (Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 || (Math.floor(a / 27) === Math.floor(b / 27) && Math.floor(a % 9 / 3) === Math.floor(b % 9 / 3))); }
export const units = Array.from({ length: 27 }, (_, u) => Array.from({ length: 9 }, (_, j) => u < 9 ? u * 9 + j : u < 18 ? j * 9 + u - 9 : Math.floor((u - 18) / 3) * 27 + (u - 18) % 3 * 3 + Math.floor(j / 3) * 9 + j % 3));
export function candidates(board: Board, index: number) { return digits.filter(n => !board.some((v, j) => v === n && peers(index, j))); }
export function conflicts(board: Board): Set<number> { const bad = new Set<number>(); units.forEach(unit => unit.forEach(i => { if (board[i] && unit.some(j => i !== j && board[j] === board[i]))
    bad.add(i); })); return bad; }
export function isVictory(board: Board) { return board.length === 81 && board.every(n => Number.isInteger(n) && n >= 1 && n <= 9) && conflicts(board).size === 0; }
