import { generatePuzzle } from './generator';
import type { Difficulty } from '../types';
self.onmessage = (event: MessageEvent<Difficulty>) => { try {
    self.postMessage({ puzzle: generatePuzzle(event.data) });
}
catch {
    self.postMessage({ error: 'Não foi possível gerar o desafio. Tente novamente.' });
} };
