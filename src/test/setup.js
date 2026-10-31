import { JSDOM } from 'jsdom';
// Use real jsdom Web Storage explicitly: Node 26's global can shadow it in Vitest.
const storageWindow = new JSDOM('', { url: 'https://sudoku.test/' }).window;
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storageWindow.localStorage });
// jsdom does not implement the native dialog lifecycle or focus trap.
HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
