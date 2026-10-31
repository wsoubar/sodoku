import { useRef } from 'react';
import type { Game } from '../types';
import { conflicts, peers } from '../sudoku/rules';
interface Props {
    game: Game;
    selected: number | null;
    select: (i: number) => void;
    input: (n: number) => void;
    erase: () => void;
    toggleNotes: () => void;
    undo: () => void;
    redo: () => void;
}
export function Board({ game, selected, select, input, erase, toggleNotes, undo, redo }: Props) {
    const cells = useRef<(HTMLButtonElement | null)[]>([]);
    const bad = conflicts(game.board);
    function navigate(e: React.KeyboardEvent, i: number) {
        const steps: Record<string, number> = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
        if (e.key in steps) {
            e.preventDefault();
            const next = (i + steps[e.key] + 81) % 81;
            select(next);
            cells.current[next]?.focus();
        }
        else if (/^[1-9]$/.test(e.key)) {
            e.preventDefault();
            input(Number(e.key));
        }
        else if (e.key === 'Backspace' || e.key === 'Delete') {
            e.preventDefault();
            erase();
        }
        else if (e.key.toLowerCase() === 'n') {
            e.preventDefault();
            toggleNotes();
        }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            if (e.shiftKey)
                redo();
            else
                undo();
        }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
            e.preventDefault();
            redo();
        }
    }
    return <div className="board-wrap"><div className="board" role="grid" aria-label="Tabuleiro de Sudoku" aria-rowcount={9} aria-colcount={9}>
 {Array.from({ length: 9 }, (_, r) => <div className="board-row" role="row" key={r}>{game.board.slice(r * 9, r * 9 + 9).map((value, c) => { const i = r * 9 + c; const same = selected !== null && value !== 0 && value === game.board[selected]; return <div role="gridcell" key={i} aria-selected={selected === i} aria-rowindex={r + 1} aria-colindex={c + 1} className={`cell ${game.initial[i] ? 'given' : ''} ${selected !== null && peers(selected, i) ? 'related' : ''} ${same ? 'same' : ''} ${bad.has(i) ? 'conflict' : ''} ${selected === i ? 'selected' : ''}`}><button ref={el => { cells.current[i] = el; }} tabIndex={i === (selected ?? 0) ? 0 : -1} disabled={game.paused || game.completed} onClick={() => select(i)} onFocus={() => select(i)} onKeyDown={e => navigate(e, i)} aria-label={`Linha ${r + 1}, coluna ${c + 1}: ${value || 'vazia'}${game.initial[i] ? ', número inicial' : ''}${bad.has(i) ? ', conflito' : ''}${game.notes[i].length ? `, anotações ${game.notes[i].join(', ')}` : ''}`} aria-readonly={!!game.initial[i]}>{value || <span className="candidates" aria-hidden="true">{Array.from({ length: 9 }, (_, n) => <span key={n}>{game.notes[i].includes(n + 1) ? n + 1 : ''}</span>)}</span>}</button></div>; })}</div>)}
 </div>{game.paused && <div className="pause-cover"><span className="pause-symbol">Ⅱ</span><h2>Um respiro.</h2><p>Sua partida está pausada.</p><button className="primary" onClick={() => document.getElementById('pause-button')?.click()}>Continuar partida</button></div>}</div>;
}
