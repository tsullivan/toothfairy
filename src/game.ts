import { spaceActive$ } from "./controls";
import { gameEnd$, endGame, gameStart$, startGame } from "./events";
import { generateScene, House } from "./scene";
import { generateCart, Cart } from "./cart";

// Layout / geometry constants to avoid magic numbers
const PLAYER_RADIUS = 12;
const HOUSE_W = 40;
const HOUSE_H = 40;
const HOUSE_HALF_W = HOUSE_W / 2; // 20
const HOUSE_TOP_OFFSET = HOUSE_H; // used as y-offset from house anchor to top (matches previous h.y - 40)

const WINDOW_W = 20;
const WINDOW_H = 15;
const WINDOW_OFFSET_X = 10; // h.x - 10
const WINDOW_OFFSET_Y = 30; // h.y - 30

function circleRectCollision(
  cx: number,
  cy: number,
  r: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 800;
  private height = 600;
  private last = 0;
  private running = false;

  // Gameplay state
  private timerSeconds = 30; // 30 second night
  private timeLeft = this.timerSeconds;
  private bag = 0; // teeth currently in the Tooth Fairy's bag (resets on visiting cart)
  private delivered = 0; // teeth that have been delivered at the cart (counts toward final score)
  private sceneIndex = 0;
  private isTransitioning = false;
  private isEnding = false; // `isEnding` marks that the night has finished and the cart should ride off.

  private x = 100;
  private y = 300;
  private speed = 180; // px per second

  private keys = new Set<string>();
  private spaceActive = false;

  private houses: House[] = [];

  // street/cart layout
  private streetY = 380;
  private streetHeight = 220;
  private cart: Cart;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context not available");
    this.ctx = ctx;

    // initialize cart from helper before layout/resize runs
    this.cart = generateCart(this.streetY, this.streetHeight);

    this.resize();
    this.setListeners();
    this.initHouses();
    this.initOverlay(); // help message
  }

  private setListeners() {
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => this.keys.add(e.key));
    window.addEventListener("keyup", (e) => this.keys.delete(e.key));

    // if user begins playing, clear overlay immediately (signal via RxJS)
    window.addEventListener("keydown", () => {
      startGame();
    });

    // add one-time subscription to start running when overlay cleared
    const startSub = gameStart$.subscribe(() => {
      this.running = true;
      startSub.unsubscribe();
    });

    // subscribe to game end signal so external handlers (and this Game) can respond
    gameEnd$.subscribe(() => this.endNight());

    // subscribe to Space active signal (throttled to 0.1s by events)
    spaceActive$.subscribe((v) => (this.spaceActive = v));
  }

  private initHouses() {
    this.houses = generateScene(this.sceneIndex, this.width, this.streetY);
  }

  private initOverlay() {
    const overlay = document.getElementById("overlay");
    if (overlay) {
      overlay.innerHTML = `<div class="help">- Move: Arrow keys<br>— Collect: Spacebar (when touching a lit window)<br> — Proceed: Move to the cart and press Spacebar</div>`;
    }

    // clear overlay when signaled via RxJS
    gameStart$.subscribe(() => {
      if (this.running && overlay) {
        overlay.innerHTML = "";
      }
    });
  }

  start() {
    // set timer for custom event to clear overlay after few seconds
    setTimeout(() => {
      startGame();
    }, 8000);

    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  private frame(ts: number) {
    const dt = (ts - this.last) / 1000;
    this.last = ts;

    if (this.running) {
      this.update(dt);
    }
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  private update(dt: number) {
    // Timer
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0 && !this.isEnding) {
      // begin end sequence: cart rides off, then show earnings
      this.isEnding = true;
      this.cart.moving = true;
      return;
    }

    // Movement (disabled during transitioning or ending)
    if (!this.isTransitioning && !this.isEnding) {
      if (this.keys.has("ArrowLeft") || this.keys.has("a"))
        this.x -= this.speed * dt;
      if (this.keys.has("ArrowRight") || this.keys.has("d"))
        this.x += this.speed * dt;
      if (this.keys.has("ArrowUp") || this.keys.has("w"))
        this.y -= this.speed * dt;
      if (this.keys.has("ArrowDown") || this.keys.has("s"))
        this.y += this.speed * dt;
    }

    // Clamp
    this.x = Math.max(0, Math.min(this.width, this.x));
    this.y = Math.max(0, Math.min(this.height, this.y));

    if (this.spaceActive && !this.isTransitioning && !this.isEnding) {
      for (const h of this.houses) {
        if (!h.collected && h.hasNightLight) {
          if (
            circleRectCollision(
              this.x,
              this.y,
              PLAYER_RADIUS,
              h.x - HOUSE_HALF_W,
              h.y - HOUSE_TOP_OFFSET,
              HOUSE_W,
              HOUSE_H
            )
          ) {
            h.collected = true;
            this.bag += 1;
            break;
          }
        }
      }

      // If touching cart and pressing Spacebar, start scene transition
      if (
        circleRectCollision(
          this.x,
          this.y,
          PLAYER_RADIUS,
          this.cart.x,
          this.cart.y - this.cart.h / 2,
          this.cart.w,
          this.cart.h
        )
      ) {
        // deliver bag contents if any, then start cart moving left to transition
        if (this.bag > 0) {
          this.delivered += this.bag;
          this.bag = 0;
        }
        this.isTransitioning = true;
        this.cart.moving = true;
      }
    }

    // Advance cart if moving (either transition or end)
    if (this.cart.moving) {
      this.cart.x -= this.cart.speed * dt;
      // when cart fully off-screen, either transition scene or end night
      if (this.cart.x + this.cart.w < 0) {
        if (this.isEnding) {
          // emit end signal for any subscribers; Game has subscribed above to call endNight()
          endGame();
          return;
        }
        if (this.isTransitioning) {
          // prepare next scene
          this.sceneIndex += 1;
          this.houses = generateScene(
            this.sceneIndex,
            this.width,
            this.streetY
          );
          // reset cart position and states
          this.cart.x = 40;
          this.cart.moving = false;
          this.isTransitioning = false;
        }
      }
    }
  }

  private endNight() {
    this.running = false;
    // Compute earnings
    const earnings = this.calculateEarnings(this.delivered);
    const overlay = document.getElementById("overlay");
    if (overlay) {
      overlay.innerHTML = `<div class="results">Night over — Delivered: ${
        this.delivered
      } — Earnings: $${earnings.toFixed(2)}</div>`;
    }
  }

  private calculateEarnings(teeth: number) {
    if (teeth <= 5) return teeth * 0.1;
    if (teeth <= 10) return teeth * 0.15;
    return teeth * 0.2;
  }

  private renderBackground() {
    const ctx = this.ctx;
    ctx.fillStyle = "#0b2a4a";
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private renderStreet() {
    const ctx = this.ctx;
    ctx.fillStyle = "#3a3a3a";
    ctx.fillRect(0, this.streetY, this.width, this.streetHeight);
  }

  private renderHouses() {
    const ctx = this.ctx;
    for (const h of this.houses) {
      ctx.fillStyle = h.collected ? "#2d2d2d" : "#8b5e3c";
      ctx.fillRect(
        h.x - HOUSE_HALF_W,
        h.y - HOUSE_TOP_OFFSET,
        HOUSE_W,
        HOUSE_H
      );

      ctx.fillStyle = h.hasNightLight && !h.collected ? "#ffd86b" : "#222";
      ctx.fillRect(
        h.x - WINDOW_OFFSET_X,
        h.y - WINDOW_OFFSET_Y,
        WINDOW_W,
        WINDOW_H
      );
    }
  }

  private renderPlayer() {
    const ctx = this.ctx;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(this.x, this.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderCart() {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "#6b4f3a";
    ctx.fillRect(
      this.cart.x,
      this.cart.y - this.cart.h / 2,
      this.cart.w,
      this.cart.h
    );
    // wheels
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(
      this.cart.x + 10,
      this.cart.y + this.cart.h / 2 - 4,
      6,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.beginPath();
    ctx.arc(
      this.cart.x + this.cart.w - 10,
      this.cart.y + this.cart.h / 2 - 4,
      6,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  private renderHUD() {
    const ctx = this.ctx;
    ctx.fillStyle = "#fff";
    ctx.font = "16px sans-serif";
    ctx.fillText(`Time: ${Math.ceil(this.timeLeft)}s`, 10, 20);
    ctx.fillText(`Bag: ${this.bag}`, 10, 40);
    ctx.fillText(`Delivered: ${this.delivered}`, 10, 60);
  }

  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.renderBackground();
    this.renderStreet();
    this.renderHouses();
    this.renderPlayer();
    this.renderCart();
    this.renderHUD();
  }

  private resize() {
    const ratio = window.devicePixelRatio || 1;
    this.width = Math.max(600, Math.min(window.innerWidth - 20, 1200));
    this.height = Math.max(400, Math.min(window.innerHeight - 20, 800));
    this.canvas.width = Math.floor(this.width * ratio);
    this.canvas.height = Math.floor(this.height * ratio);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    // update layout dependent positions
    this.cart.y = this.streetY + this.streetHeight / 2;
  }
}
