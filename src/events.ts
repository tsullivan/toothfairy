import { Subject } from "rxjs";

// Subject used to signal the in-game overlay should be cleared
export const gameStart$ = new Subject<void>();

export function startGame() {
  gameStart$.next();
}

// Subject used to signal the game has ended. Call `endGame()` to emit.
export const gameEnd$ = new Subject<void>();

export function endGame() {
  gameEnd$.next();
}
