import { useEffect, useRef, useState } from 'react';
import { labels, type Difficulty } from '../types';
export function NewGame({ current, onClose, onStart, busy, error }: {
    current: boolean;
    onClose: () => void;
    onStart: (d: Difficulty) => void;
    busy: boolean;
    error: string;
}) {
    const [difficulty, setDifficulty] = useState<Difficulty>('easy');
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { const el = dialog.current; el?.showModal(); return () => el?.close(); }, []);
    return <dialog ref={dialog} onCancel={e => { e.preventDefault(); if (current && !busy)
        onClose(); }} aria-labelledby="new-title"><div className="dialog-content"><span className="eyebrow">SEU PRÓXIMO DESAFIO</span><h2 id="new-title">Encontre seu ritmo.</h2><p>{current ? 'O progresso da partida atual será substituído.' : 'Escolha um nível e dê espaço para o foco.'}</p><fieldset disabled={busy}><legend>Dificuldade estimada</legend>{(['easy', 'medium', 'hard'] as const).map((d, i) => <label className={`difficulty-option ${difficulty === d ? 'chosen' : ''}`} key={d}><input type="radio" name="difficulty" value={d} checked={difficulty === d} onChange={() => setDifficulty(d)}/><span><strong>{labels[d]}</strong><small>{['Para aquecer a mente', 'Um pouco mais de atenção', 'Para mergulhar no desafio'][i]}</small></span><span aria-hidden="true">{'•'.repeat(i + 1)}</span></label>)}</fieldset><p className="fine">Níveis estimados pela complexidade do resolvedor; a percepção de dificuldade pode variar.</p>{error && <p role="alert" className="error-text">{error}</p>}<button className="primary wide" disabled={busy} onClick={() => onStart(difficulty)}>{busy ? 'Preparando seu tabuleiro…' : 'Começar partida →'}</button>{current && <button className="text-button wide" disabled={busy} onClick={onClose}>Voltar à partida</button>}</div></dialog>;
}
