import { Subject } from "rxjs";

// Subject used to signal the in-game overlay should be cleared
export const overlayClear$ = new Subject<void>();

export function clearOverlay() {
  overlayClear$.next();
}
