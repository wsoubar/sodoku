import { beforeEach, describe, expect, it } from 'vitest';
import type { Game } from '../types';
import { createGame, enter, erase, giveHint, redo, undo } from '../game/state';
import { peers } from '../sudoku/rules';
import { generatePuzzle } from '../sudoku/generator';
import { decode, emptySaved, load, save, STORAGE_KEY } from '../game/persistence';
let game: Game;
let a: number;
let b: number;
beforeEach(() => { game = createGame(generatePuzzle('easy')); [a, b] = game.initial.flatMap((n, i) => n ? [] : [i]); localStorage.clear(); });
describe('Estado da partida', () => {
    it('bloqueia edição de números iniciais', () => { const i = game.initial.findIndex(Boolean); expect(enter(game, i, 2)).toBe(game); });
    it('permite erros e os contabiliza sem impedir a correção', () => { const wrong = game.solution[a] % 9 + 1; const g = enter(game, a, wrong); expect(g.board[a]).toBe(wrong); expect(g.errors).toBe(1); expect(enter(g, a, game.solution[a]).errors).toBe(1); });
    it('desfaz e refaz preservando métricas acumuladas', () => { const g = enter(game, a, game.solution[a]); const back = undo(g); expect(back.board).toEqual(game.board); expect(back.moves).toBe(1); expect(redo(back).board).toEqual(g.board); expect(enter(back, b, 2).future).toHaveLength(0); });
    it('alterna candidatos sem alterar o número ou somar erros', () => { const g = enter(enter(game, a, 2, true), a, 7, true); expect(g.notes[a]).toEqual([2, 7]); expect(g.board[a]).toBe(0); expect(g.errors).toBe(0); expect(enter(g, a, 2, true).notes[a]).toEqual([7]); expect(undo(g).notes[a]).toEqual([2]); expect(redo(undo(g)).notes[a]).toEqual([2, 7]); });
    it('limpa anotações e restaura ao desfazer', () => { const g = enter(game, a, 2, true); expect(erase(g, a).notes[a]).toEqual([]); expect(undo(erase(g, a)).notes[a]).toEqual([2]); const filled = enter(g, a, game.solution[a]); expect(filled.notes[a]).toEqual([]); expect(erase(filled, a).board[a]).toBe(0); expect(enter(filled, a, 3, true)).toBe(filled); });
    it('remove candidatos dos pares ao preencher e restaura com desfazer', () => { const holes = game.initial.flatMap((n, i) => n ? [] : [i]); a = holes.find(i => holes.some(j => peers(i, j)))!; const p = holes.find(i => peers(a, i))!; const annotated = enter(game, p, game.solution[a], true); const filled = enter(annotated, a, game.solution[a]); expect(filled.notes[p]).toEqual([]); expect(undo(filled).notes[p]).toEqual([game.solution[a]]); });
    it('revela a célula correta e conta a dica mesmo após desfazer', () => { const result = giveHint(game, a); expect(result.index).toBe(a); expect(result.game.board[a]).toBe(game.solution[a]); expect(result.game.hints).toBe(1); expect(undo(result.game).hints).toBe(1); });
    it('dica seleciona outra célula se a seleção for inicial ou já correta', () => { const i = game.initial.findIndex(Boolean); expect(giveHint(game, i).index).toBe(a); expect(giveHint(enter(game, a, game.solution[a]), a).index).toBe(b); });
    it('detecta vitória e bloqueia edição posterior', () => { let g = game; for (let i = 0; i < 81; i++)
        if (!g.initial[i])
            g = enter(g, i, g.solution[i]); expect(g.completed).toBe(true); expect(enter(g, a, 0)).toBe(g); expect(undo(g)).toBe(g); });
    it('bloqueia jogadas, anotações e histórico durante a pausa', () => { const g = { ...enter(game, a, 2), paused: true }; expect(enter(g, b, 3)).toBe(g); expect(enter(g, b, 3, true)).toBe(g); expect(erase(g, a)).toBe(g); expect(undo(g)).toBe(g); expect(redo(g)).toBe(g); expect(giveHint(g, b).game).toBe(g); });
});
describe('Persistência versionada', () => {
    it('recupera tempo, dificuldade, erros, anotações e os dois históricos', () => { const g = { ...undo(enter(enter(game, a, 2, true), b, 3)), elapsed: 123, paused: true }; const data = { ...emptySaved(), game: g }; expect(save(data)).toBe(true); expect(load().data).toEqual(data); });
    it.each(['{', 'null', '{}', '{"version":2}'])('trata dados incompatíveis %s', raw => { localStorage.setItem(STORAGE_KEY, raw); expect(load().data.game).toBe(null); expect(load().warning).not.toBe(''); });
    it('rejeita estado e histórico corrompidos', () => { const data = { ...emptySaved(), game }; expect(decode(JSON.stringify({ ...data, game: { ...game, board: [1] } }))).toBeNull(); expect(decode(JSON.stringify({ ...data, game: { ...game, past: [{ board: game.board, notes: [] }] } }))).toBeNull(); expect(decode(JSON.stringify({ ...data, game: { ...game, completed: true } }))).toBeNull(); });
    it('trata armazenamento bloqueado ou cheio', () => { expect(load({ getItem: () => { throw Error(); } }).warning).not.toBe(''); expect(save(emptySaved(), { setItem: () => { throw Error(); } })).toBe(false); });
    it('preserva estatísticas e tema', () => { const data = { ...emptySaved(), game, theme: 'dark' as const, results: [{ id: 'test', difficulty: game.difficulty, elapsed: 99, errors: 2, hints: 1, moves: 40, date: new Date().toISOString() }] }; save(data); expect(load().data).toEqual(data); });
});
