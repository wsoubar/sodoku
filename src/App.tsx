import { useEffect, useRef, useState } from 'react';
import { Board } from './components/Board';
import { NewGame } from './components/NewGame';
import { createGame, enter, erase, giveHint, redo, undo } from './game/state';
import { useGame } from './game/useGame';
import { labels, type Difficulty, type Puzzle } from './types';
const time = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
export default function App() {
    const { data, setGame, warning, toggleTheme } = useGame();
    const game = data.game;
    const [selected, setSelected] = useState<number | null>(null);
    const [notes, setNotes] = useState(false);
    const [newGame, setNewGame] = useState(!game);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [restart, setRestart] = useState(false);
    const worker = useRef<Worker | null>(null);
    const restartDialog = useRef<HTMLDialogElement>(null);
    useEffect(() => () => worker.current?.terminate(), []);
    useEffect(() => { document.documentElement.dataset.theme = data.theme; }, [data.theme]);
    useEffect(() => { if (restart)
        restartDialog.current?.showModal(); }, [restart]);
    const start = (difficulty: Difficulty) => { setBusy(true); setError(''); worker.current?.terminate(); try {
        const w = new Worker(new URL('./sudoku/generator.worker.ts', import.meta.url), { type: 'module' });
        worker.current = w;
        w.onmessage = (event: MessageEvent<{
            puzzle?: Puzzle;
            error?: string;
        }>) => { setBusy(false); if (event.data.puzzle) {
            setGame(createGame(event.data.puzzle));
            setSelected(null);
            setNotes(false);
            setNewGame(false);
            setMessage('Nova partida pronta. Bom jogo!');
        }
        else
            setError(event.data.error ?? 'Tente novamente.'); w.terminate(); };
        w.onerror = () => { setBusy(false); setError('Não foi possível preparar o tabuleiro. Tente novamente.'); w.terminate(); };
        w.postMessage(difficulty);
    }
    catch {
        setBusy(false);
        setError('Seu navegador não conseguiu iniciar o gerador. Tente atualizar a página.');
    } };
    const input = (n: number) => { if (selected === null) {
        setMessage('Selecione uma célula para preencher.');
        return;
    } setGame(g => enter(g, selected, n, notes)); };
    const remove = () => { if (selected !== null)
        setGame(g => erase(g, selected)); };
    const hint = () => { if (!game)
        return; const next = giveHint(game, selected); setGame(next.game); if (next.index !== null) {
        setSelected(next.index);
        setMessage(`Dica: linha ${Math.floor(next.index / 9) + 1}, coluna ${next.index % 9 + 1} preenchida com ${game.solution[next.index]}. Uma dica foi contabilizada.`);
    } };
    const locked = !game || game.paused || game.completed || busy;
    const completed = data.results.length;
    const best = game ? data.results.filter(r => r.difficulty === game.difficulty).reduce<number | null>((b, r) => b === null ? r.elapsed : Math.min(b, r.elapsed), null) : null;
    return <div className="app-shell"><header className="topbar"><a href="./" className="brand" aria-label="Sereno Sudoku"><span className="brand-mark" aria-hidden="true">▦</span> sereno<span className="brand-sub">SUDOKU</span></a><button className="theme-button" onClick={toggleTheme} aria-label={`Ativar tema ${data.theme === 'light' ? 'escuro' : 'claro'}`}>{data.theme === 'light' ? '☾' : '☀'}<span>{data.theme === 'light' ? 'Escurecer' : 'Clarear'}</span></button></header>
 <main><div className="intro"><div><span className="eyebrow">MENOS RUÍDO. MAIS FOCO.</span><h1>Seu momento de lógica.</h1><p>Um número de cada vez. No seu ritmo.</p></div><button className="primary new-button" onClick={() => setNewGame(true)}>＋ Novo jogo</button></div>
 {warning && <p role="alert" className="warning">{warning}</p>}
 <div className="game-layout"><section className="play-area" aria-label="Partida"><div className="game-meta"><div><span className="meta-label">Dificuldade</span><strong><span className="level-dot"/>{game ? labels[game.difficulty] : '—'}</strong></div><div><span className="meta-label">Tempo</span><strong className="timer">{time(game?.elapsed ?? 0)}<button id="pause-button" className="icon-button" aria-label={game?.paused ? 'Continuar cronômetro' : 'Pausar partida'} disabled={!game || game.completed} onClick={() => setGame(g => ({ ...g, paused: !g.paused }))}>{game?.paused ? '▷' : 'Ⅱ'}</button></strong></div><div><span className="meta-label">Erros</span><strong>{game?.errors ?? 0}<span className="unlimited">sem limite</span></strong></div></div>
 {game ? <Board game={game} selected={selected} select={setSelected} input={input} erase={remove} toggleNotes={() => setNotes(n => !n)} undo={() => setGame(undo)} redo={() => setGame(redo)}/> : <div className="empty-board">Seu próximo momento de foco começa aqui.</div>}
 <div className="board-caption"><span className="save-dot"/>{warning ? 'Armazenamento com aviso' : 'Progresso salvo neste navegador'}<span>9 × 9 possibilidades</span></div>
 </section><aside className="side-panel" aria-label="Controles da partida"><div className="panel-heading"><span className="eyebrow">FAÇA SUA JOGADA</span><span className="note-badge">{notes ? 'Anotações' : 'Números'}</span></div><div className="number-pad">{Array.from({ length: 9 }, (_, i) => <button key={i} disabled={locked} onClick={() => input(i + 1)} aria-label={`Inserir ${i + 1}`}><span>{i + 1}</span><small>{game ? Math.max(0, 9 - game.board.filter(n => n === i + 1).length) : 9} restantes</small></button>)}</div><div className="tools"><button disabled={locked} onClick={remove}><span aria-hidden="true">⌫</span>Apagar</button><button disabled={locked} aria-pressed={notes} className={notes ? 'active' : ''} onClick={() => setNotes(n => !n)}><span aria-hidden="true">✎</span>Anotações<small>{notes ? 'Ativadas' : 'Desativadas'}</small></button><button disabled={locked || !game?.past.length} onClick={() => setGame(undo)}><span aria-hidden="true">↶</span>Desfazer</button><button disabled={locked || !game?.future.length} onClick={() => setGame(redo)}><span aria-hidden="true">↷</span>Refazer</button></div><button className="hint-button" disabled={locked} onClick={hint}><span aria-hidden="true">✧</span> Preciso de uma dica <small>{game?.hints ?? 0} usadas</small></button><div className="tip"><span className="eyebrow">UM LEMBRETE GENTIL</span><p>Cada linha, coluna e bloco deve conter os números de 1 a 9, sem repetir.</p><span className="keyboard-tip">Use as setas para navegar e N para anotar.</span></div><button className="text-button restart-button" disabled={!game || busy} onClick={() => setRestart(true)}>↻ Reiniciar esta partida</button></aside></div>
 <p role="status" aria-live="polite" className="status-message">{message || (notes ? 'Modo de anotações ativo. Selecione uma célula vazia e marque seus candidatos.' : 'Selecione uma célula e use o teclado ou os números ao lado.')}</p>
 <section className="stats-strip" aria-label="Suas estatísticas"><div><span className="stat-icon" aria-hidden="true">♧</span><span><strong>{completed}</strong><small>partidas concluídas</small></span></div><div><span className="stat-icon" aria-hidden="true">◷</span><span><strong>{best === null ? '—' : time(best)}</strong><small>melhor tempo · {game ? labels[game.difficulty] : 'seu nível'}</small></span></div><p>Pequenas pausas.<br /><strong>Boas descobertas.</strong></p></section>
 <details className="help"><summary>Como jogar e atalhos</summary><p>Preencha todas as células com números de 1 a 9. As células iniciais não podem ser alteradas. Vermelho indica repetição na linha, coluna ou bloco. O contador soma cada preenchimento diferente da solução, mesmo sem conflito visível; erros não encerram a partida.</p><p>Setas: navegar · 1–9: preencher · Delete/Backspace: apagar · N: anotações · Ctrl/⌘ + Z: desfazer · Ctrl/⌘ + Shift + Z ou Ctrl/⌘ + Y: refazer. Os atalhos funcionam com o foco no tabuleiro. Uma dica revela uma célula correta e é contabilizada. Anotações são removidas dos pares quando um número é preenchido. Desfazer restaura números e anotações; erros, dicas e movimentos permanecem contabilizados.</p><p>Os níveis são estimativas da ambiguidade de candidatos e ramificações do resolvedor, e não uma medida exata da dificuldade humana. Pausar oculta o tabuleiro e bloqueia as jogadas.</p></details>
 </main><footer>Feito para exercitar a mente, sem pressa.<span>sereno · sudoku</span></footer>
 {newGame && <NewGame current={!!game} onClose={() => setNewGame(false)} onStart={start} busy={busy} error={error}/>}
 {restart && <dialog ref={restartDialog} onCancel={() => setRestart(false)} aria-labelledby="restart-title"><div className="dialog-content"><h2 id="restart-title">Começar de novo?</h2><p>O mesmo desafio, com o tempo, erros, dicas e anotações zerados. Suas estatísticas concluídas serão preservadas.</p><button className="primary wide" onClick={() => { if (game)
        setGame(createGame(game)); setRestart(false); setSelected(null); setMessage('Partida reiniciada.'); }}>Reiniciar partida</button><button className="text-button wide" onClick={() => setRestart(false)}>Continuar jogando</button></div></dialog>}
 {game?.completed && !newGame && !restart && <Completion elapsed={game.elapsed} errors={game.errors} hints={game.hints} moves={game.moves} onNew={() => setNewGame(true)}/>}
 </div>;
}
function Completion({ elapsed, errors, hints, moves, onNew }: {
    elapsed: number;
    errors: number;
    hints: number;
    moves: number;
    onNew: () => void;
}) { const ref = useRef<HTMLDialogElement>(null); const [closed, setClosed] = useState(false); useEffect(() => { ref.current?.showModal(); }, []); if (closed)
    return <button className="completion-banner" onClick={onNew}>✓ Desafio concluído em {time(elapsed)} · Jogar novamente →</button>; return <dialog ref={ref} aria-labelledby="win-title" onCancel={() => setClosed(true)}><div className="dialog-content completion"><span className="win-icon">✧</span><span className="eyebrow">CADA PEÇA EM SEU LUGAR</span><h2 id="win-title">Muito bem. Você conseguiu!</h2><p>Mais um desafio resolvido, um número de cada vez.</p><div className="win-stats"><div><strong>{time(elapsed)}</strong><small>tempo</small></div><div><strong>{errors}</strong><small>erros</small></div><div><strong>{hints}</strong><small>dicas</small></div><div><strong>{moves}</strong><small>jogadas</small></div></div><button className="primary wide" onClick={onNew}>Um novo desafio →</button><button className="text-button wide" onClick={() => setClosed(true)}>Ver tabuleiro concluído</button></div></dialog>; }
