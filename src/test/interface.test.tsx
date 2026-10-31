import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Board } from '../components/Board';
import { createGame, enter } from '../game/state';
import { generatePuzzle } from '../sudoku/generator';
import { useGame } from '../game/useGame';
import { STORAGE_KEY } from '../game/persistence';
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });
it('aceita seleção por clique, navegação, números e atalhos', () => {
    const game = createGame(generatePuzzle('easy'));
    const select = vi.fn(), input = vi.fn(), erase = vi.fn(), undo = vi.fn(), redo = vi.fn(), toggleNotes = vi.fn();
    render(<Board game={game} selected={0} select={select} input={input} erase={erase} undo={undo} redo={redo} toggleNotes={toggleNotes}/>);
    const cell = screen.getAllByRole('button')[0];
    fireEvent.click(cell);
    expect(select).toHaveBeenCalledWith(0);
    fireEvent.keyDown(cell, { key: 'ArrowRight' });
    expect(select).toHaveBeenCalledWith(1);
    fireEvent.keyDown(cell, { key: '7' });
    expect(input).toHaveBeenCalledWith(7);
    fireEvent.keyDown(cell, { key: 'Delete' });
    fireEvent.keyDown(cell, { key: 'Backspace' });
    expect(erase).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(cell, { key: 'n' });
    expect(toggleNotes).toHaveBeenCalledOnce();
    fireEvent.keyDown(cell, { key: 'z', ctrlKey: true });
    expect(undo).toHaveBeenCalledOnce();
    fireEvent.keyDown(cell, { key: 'z', ctrlKey: true, shiftKey: true });
    expect(redo).toHaveBeenCalledOnce();
});
it('oculta tabuleiro em pausa e desabilita as células', () => { const game = { ...createGame(generatePuzzle('easy')), paused: true }; render(<Board game={game} selected={null} select={vi.fn()} input={vi.fn()} erase={vi.fn()} undo={vi.fn()} redo={vi.fn()} toggleNotes={vi.fn()}/>); expect(screen.getByText('Sua partida está pausada.')).toBeTruthy(); expect(screen.getAllByRole('gridcell')).toHaveLength(81); expect(screen.getAllByRole('button').slice(0, 81).every(b => (b as HTMLButtonElement).disabled)).toBe(true); });
it('preserva cronômetro, pausa, restauração e registra vitória uma única vez', () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useGame());
    const game = createGame(generatePuzzle('easy'));
    act(() => result.current.setGame(game));
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.data.game?.elapsed).toBe(3);
    act(() => result.current.setGame(g => ({ ...g, paused: true })));
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.data.game?.elapsed).toBe(3);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).game.paused).toBe(true);
    unmount();
    const restored = renderHook(() => useGame());
    expect(restored.result.current.data.game?.elapsed).toBe(3);
    act(() => restored.result.current.setGame(g => ({ ...g, paused: false })));
    act(() => restored.result.current.setGame(g => { for (let i = 0; i < 81; i++)
        if (!g.initial[i])
            g = enter(g, i, g.solution[i]); return g; }));
    expect(restored.result.current.data.results).toHaveLength(1);
    act(() => restored.result.current.setGame(g => ({ ...g })));
    expect(restored.result.current.data.results).toHaveLength(1);
    act(() => vi.advanceTimersByTime(3000));
    expect(restored.result.current.data.game?.elapsed).toBe(3);
});
it('permite iniciar e concluir uma partida pelos controles da aplicação', async () => {
    const { default: App } = await import('../App');
    const { default: userEvent } = await import('@testing-library/user-event');
    const puzzle = generatePuzzle('easy');
    class TestWorker {
        onmessage: ((event: MessageEvent) => void) | null = null;
        onerror = null;
        postMessage() { queueMicrotask(() => this.onmessage?.({ data: { puzzle } } as MessageEvent)); }
        terminate() { }
    }
    vi.stubGlobal('Worker', TestWorker);
    const show = vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) { this.setAttribute('open', ''); });
    const close = vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) { this.removeAttribute('open'); });
    try {
        const user = userEvent.setup();
        render(<App />);
        await user.click(screen.getByRole('button', { name: 'Começar partida →' }));
        expect(await screen.findByRole('grid')).toBeTruthy();
        const index = puzzle.initial.findIndex(n => !n);
        const cell = screen.getByRole('button', { name: `Linha ${Math.floor(index / 9) + 1}, coluna ${index % 9 + 1}: vazia` });
        await user.click(cell);
        await user.click(screen.getByRole('button', { name: `Inserir ${puzzle.solution[index]}` }));
        expect(screen.getByRole('button', { name: `Linha ${Math.floor(index / 9) + 1}, coluna ${index % 9 + 1}: ${puzzle.solution[index]}` })).toBeTruthy();
        for (let i = 0; i < puzzle.initial.filter(n => !n).length - 1; i++)
            await user.click(screen.getByRole('button', { name: /Preciso de uma dica/ }));
        expect(await screen.findByRole('heading', { name: 'Muito bem. Você conseguiu!' })).toBeTruthy();
        expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).results).toHaveLength(1);
        await user.click(screen.getByRole('button', { name: 'Ver tabuleiro concluído' }));
        expect(screen.getByRole('button', { name: /Desafio concluído em/ })).toBeTruthy();
    }
    finally {
        show.mockRestore();
        close.mockRestore();
        vi.unstubAllGlobals();
    }
}, 15000);
