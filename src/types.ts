export type Board = number[];
export type Difficulty = 'easy' | 'medium' | 'hard';
export const labels: Record<Difficulty, string> = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };
export interface Puzzle {
    initial: Board;
    solution: Board;
    difficulty: Difficulty;
    score: number;
}
export interface Snapshot {
    board: Board;
    notes: number[][];
}
export interface Game extends Puzzle, Snapshot {
    id: string;
    elapsed: number;
    errors: number;
    hints: number;
    moves: number;
    paused: boolean;
    completed: boolean;
    past: Snapshot[];
    future: Snapshot[];
}
export interface Result {
    id: string;
    difficulty: Difficulty;
    elapsed: number;
    errors: number;
    hints: number;
    moves: number;
    date: string;
}
export interface Saved {
    version: 1;
    game: Game | null;
    results: Result[];
    theme: 'light' | 'dark';
}
