import type { Game, Puzzle, Snapshot } from '../types';
import { isVictory, peers } from '../sudoku/rules';
export function createGame(puzzle: Puzzle): Game { return { ...puzzle, id: crypto.randomUUID(), board: [...puzzle.initial], notes: Array.from({ length: 81 }, () => []), elapsed: 0, errors: 0, hints: 0, moves: 0, paused: false, completed: false, past: [], future: [] }; }
const snapshot = (g: Game): Snapshot => ({ board: [...g.board], notes: g.notes.map(n => [...n]) });
export function enter(game: Game, index: number, value: number, note = false, hint = false): Game {
    if (game.paused || game.completed || game.initial[index] || index < 0 || index > 80 || value < 0 || value > 9 || !Number.isInteger(value))
        return game;
    if (note && (!value || game.board[index]))
        return game;
    if (!note && game.board[index] === value)
        return game;
    const next = { ...game, ...snapshot(game), past: [...game.past, snapshot(game)], future: [], moves: game.moves + 1 };
    if (note)
        next.notes[index] = next.notes[index].includes(value) ? next.notes[index].filter(n => n !== value) : [...next.notes[index], value].sort();
    else {
        next.board[index] = value;
        next.notes[index] = [];
        if (value)
            next.notes = next.notes.map((n, i) => peers(index, i) ? n.filter(v => v !== value) : n);
        if (value && value !== game.solution[index])
            next.errors++;
    }
    if (hint)
        next.hints++;
    next.completed = isVictory(next.board);
    return next;
}
export function erase(game: Game, index: number): Game { if (game.notes[index]?.length && !game.board[index] && !game.paused && !game.completed && !game.initial[index]) {
    const next = { ...game, ...snapshot(game), past: [...game.past, snapshot(game)], future: [], moves: game.moves + 1 };
    next.notes[index] = [];
    return next;
} return enter(game, index, 0); }
export function undo(game: Game): Game { if (!game.past.length || game.paused || game.completed)
    return game; return { ...game, ...game.past.at(-1)!, past: game.past.slice(0, -1), future: [...game.future, snapshot(game)] }; }
export function redo(game: Game): Game { if (!game.future.length || game.paused || game.completed)
    return game; const next = { ...game, ...game.future.at(-1)!, past: [...game.past, snapshot(game)], future: game.future.slice(0, -1) }; return { ...next, completed: isVictory(next.board) }; }
export function giveHint(game: Game, selected: number | null): {
    game: Game;
    index: number | null;
} { const index = selected !== null && !game.initial[selected] && game.board[selected] !== game.solution[selected] ? selected : game.board.findIndex((n, i) => n !== game.solution[i]); if (index < 0)
    return { game, index: null }; return { game: enter(game, index, game.solution[index], false, true), index }; }
