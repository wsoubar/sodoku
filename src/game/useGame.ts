import { useEffect, useState } from 'react';
import type { Game, Saved } from '../types';
import { load, save } from './persistence';
export function useGame() {
    const [initial] = useState(() => load());
    const [data, setData] = useState<Saved>(initial.data);
    const [warning, setWarning] = useState(initial.warning);
    useEffect(() => { if (!save(data))
        setWarning('Não foi possível salvar o progresso. Verifique o espaço e as permissões do navegador.'); }, [data]);
    const setGame = (update: Game | ((game: Game) => Game)) => setData(previous => {
        const game = typeof update === 'function' ? previous.game ? update(previous.game) : null : update;
        if (!game)
            return previous;
        const results = game.completed && !previous.results.some(r => r.id === game.id) ? [...previous.results, { id: game.id, difficulty: game.difficulty, elapsed: game.elapsed, errors: game.errors, hints: game.hints, moves: game.moves, date: new Date().toISOString() }] : previous.results;
        return { ...previous, game, results };
    });
    const running = !!data.game && !data.game.paused && !data.game.completed;
    useEffect(() => { if (!running)
        return; let last = Date.now(); const timer = setInterval(() => { const now = Date.now(); const seconds = Math.floor((now - last) / 1000); if (seconds > 0) {
        last += seconds * 1000;
        setData(p => p.game && !p.game.paused && !p.game.completed ? { ...p, game: { ...p.game, elapsed: p.game.elapsed + seconds } } : p);
    } }, 250); return () => clearInterval(timer); }, [running, data.game?.id]);
    return { data, setGame, warning, toggleTheme: () => setData(p => ({ ...p, theme: p.theme === 'light' ? 'dark' : 'light' })) };
}
