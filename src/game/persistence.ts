import type { Game, Result, Saved, Snapshot } from '../types';
import { isVictory } from '../sudoku/rules';
import { classify } from '../sudoku/generator';
import { solve } from '../sudoku/solver';
export const STORAGE_KEY = 'sereno-sudoku-v1';
export const emptySaved = (): Saved => ({ version: 1, game: null, results: [], theme: matchMediaSafe() ? 'dark' : 'light' });
function matchMediaSafe() { return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches; }
const record = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const integer = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
const difficulty = (x: unknown) => ['easy', 'medium', 'hard'].includes(x as string);
function board(x: unknown): x is number[] { return Array.isArray(x) && x.length === 81 && x.every(n => integer(n) && n <= 9); }
function snapshot(x: unknown, initial: number[]): x is Snapshot { return record(x) && board(x.board) && x.board.every((n, i) => !initial[i] || n === initial[i]) && Array.isArray(x.notes) && x.notes.length === 81 && x.notes.every((a, i) => Array.isArray(a) && a.length <= 9 && new Set(a).size === a.length && a.every(n => integer(n) && n >= 1 && n <= 9) && (!x.board || !(x.board as number[])[i] || a.length === 0)); }
function validGame(x: unknown): x is Game {
    if (!record(x) || !board(x.initial) || !board(x.solution) || !isVictory(x.solution) || !x.initial.every((n, i) => !n || n === (x.solution as number[])[i]) || !snapshot(x, x.initial))
        return false;
    return typeof x.id === 'string' && x.id.length > 0 && difficulty(x.difficulty) && typeof x.score === 'number' && Number.isFinite(x.score) && x.score >= 0 && classify(x.score) === x.difficulty && ['elapsed', 'errors', 'hints', 'moves'].every(k => integer(x[k])) && typeof x.paused === 'boolean' && typeof x.completed === 'boolean' && x.completed === isVictory(x.board as number[]) && Array.isArray(x.past) && x.past.every(s => snapshot(s, x.initial as number[])) && Array.isArray(x.future) && x.future.every(s => snapshot(s, x.initial as number[])) && solve(x.initial).count === 1;
}
function result(x: unknown): x is Result { return record(x) && typeof x.id === 'string' && difficulty(x.difficulty) && ['elapsed', 'errors', 'hints', 'moves'].every(k => integer(x[k])) && typeof x.date === 'string' && Number.isFinite(Date.parse(x.date)); }
export function decode(raw: string | null): Saved | null {
    if (!raw)
        return null;
    try {
        const x: unknown = JSON.parse(raw);
        if (!record(x) || x.version !== 1 || (x.theme !== 'light' && x.theme !== 'dark') || !Array.isArray(x.results) || !x.results.every(result) || (x.game !== null && !validGame(x.game)))
            return null;
        return x as unknown as Saved;
    }
    catch {
        return null;
    }
}
export function load(storage?: Pick<Storage, 'getItem'>): {
    data: Saved;
    warning: string;
} { try {
    const raw = (storage ?? globalThis.localStorage).getItem(STORAGE_KEY);
    const data = decode(raw);
    return { data: data ?? emptySaved(), warning: raw && !data ? 'O progresso salvo era inválido ou incompatível. Você pode começar uma nova partida.' : '' };
}
catch {
    return { data: emptySaved(), warning: 'O armazenamento local está indisponível. O progresso ficará apenas nesta aba.' };
} }
export function save(data: Saved, storage?: Pick<Storage, 'setItem'>) { try {
    (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
}
catch {
    return false;
} }
