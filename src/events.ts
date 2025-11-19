import { Subject, BehaviorSubject, fromEvent } from "rxjs";
import { filter } from "rxjs/operators";

// Subject used to signal the in-game overlay should be cleared
export const overlayClear$ = new Subject<void>();

export function clearOverlay() {
  overlayClear$.next();
}

// BehaviorSubject that indicates whether the Space key is "active".
// When the user presses Space, spaceActive$ will emit `true` and after
// 100ms it will emit `false` again. This throttles Space to a 0.1s active window.
export const spaceActive$ = new BehaviorSubject<boolean>(false);

// Listen for keydown globally and set the space active flag for 100ms.
fromEvent<KeyboardEvent>(window, "keydown")
  .pipe(
    // only react to Space and only on the initial keydown (ignore auto-repeat)
    filter((e) => (e.code === "Space" || e.key === " " || e.key === "Spacebar") && !e.repeat)
  )
  .subscribe((e) => {
    // prevent page from scrolling when Space is used for gameplay
    e.preventDefault();
    // set active for a short window
    spaceActive$.next(true);
    setTimeout(() => spaceActive$.next(false), 100);
  });
