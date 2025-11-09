import { Game } from "./game";

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement | null;
if (!canvas) throw new Error("Canvas element not found");

const game = new Game(canvas);

// Start the game
game.start();

// Expose for debug
// @ts-ignore
window.__game = game;
