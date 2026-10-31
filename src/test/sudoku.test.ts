import { describe, expect, it } from 'vitest';
import { candidates, conflicts, isVictory, units } from '../sudoku/rules';
import { classify, complexity, generatePuzzle, generateSolution } from '../sudoku/generator';
import { solve } from '../sudoku/solver';
const full = Array.from({ length: 81 }, (_, i) => (Math.floor(i / 9) * 3 + Math.floor(Math.floor(i / 9) / 3) + i % 9) % 9 + 1);
describe('Regras do Sudoku', () => {
    it('valida todas as linhas, colunas e blocos', () => { expect(isVictory(full)).toBe(true); expect(units).toHaveLength(27); for (const unit of units)
        expect(new Set(unit.map(i => full[i])).size).toBe(9); });
    it.each([[0, 1], [0, 9], [0, 10]])('detecta conflito entre %i e %i', (a, b) => { const board = Array(81).fill(0); board[a] = board[b] = 3; expect([...conflicts(board)]).toEqual(expect.arrayContaining([a, b])); });
    it('ignora vazios e não aponta conflito entre células independentes', () => { const board = Array(81).fill(0); board[0] = board[40] = 2; expect(conflicts(board).size).toBe(0); });
    it('não aceita tabuleiro incompleto ou valores inválidos como vitória', () => { expect(isVictory(full.slice(1))).toBe(false); expect(isVictory(full.map((n, i) => i === 0 ? 0 : n))).toBe(false); expect(isVictory(Array(81).fill(10))).toBe(false); });
    it('calcula candidatos respeitando os três grupos', () => { const board = [...full]; board[0] = 0; expect(candidates(board, 0)).toEqual([1]); });
});
describe('Resolvedor e gerador', () => {
    it('gera soluções completas e válidas', () => { for (let i = 0; i < 8; i++)
        expect(isVictory(generateSolution())).toBe(true); });
    it('conta até duas soluções e não altera o argumento', () => { const board = Array(81).fill(0); expect(solve(board).count).toBe(2); expect(board).toEqual(Array(81).fill(0)); });
    it('rejeita tabuleiros inválidos e sem solução', () => { const invalid = [...full]; invalid[0] = invalid[1]; expect(solve(invalid).count).toBe(0); expect(solve([0]).count).toBe(0); const impossible = Array(81).fill(0); for (let i = 0; i < 8; i++)
        impossible[i] = i + 1; impossible[17] = 9; expect(solve(impossible).count).toBe(0); });
    it.each(['easy', 'medium', 'hard'] as const)('gera desafios únicos no nível estimado %s', difficulty => { for (let i = 0; i < 3; i++) {
        const p = generatePuzzle(difficulty);
        expect(isVictory(p.solution)).toBe(true);
        expect(p.initial.filter(Boolean).length).toBeLessThan(52);
        expect(solve(p.initial).count).toBe(1);
        expect(solve(p.initial).solution).toEqual(p.solution);
        expect(classify(complexity(p.initial))).toBe(difficulty);
        expect(p.score).toBe(complexity(p.initial));
    } }, 30000);
});
