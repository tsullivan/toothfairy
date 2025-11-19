import { overlayClear$, clearOverlay } from "./events";

class SceneGenerator {
  generate(sceneIndex: number, width: number, streetY: number) {
    const houses: Array<{
      //
      x: number;
      y: number;
      hasNightLight: boolean;
      collected: boolean;
    }> = [];
    
    const base = 10 + sceneIndex * 2;
    const chance = Math.max(0.2, 0.6 - sceneIndex * 0.05);

    // Layout constants
    const HOUSES_PER_ROW = 10;
    const ROW_HEIGHT = 60; // vertical spacing between rows
    const MAX_HOUSES = 50; // hard cap for performance/space

    // Cap the number of houses per scene
    const count = Math.min(base, MAX_HOUSES);

    // Determine spacing across a single row (use HOUSES_PER_ROW as max columns)
    const cols = Math.min(count, HOUSES_PER_ROW);
    const HOUSE_SPACING = Math.max(50, Math.floor((width - 200) / cols));

    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / HOUSES_PER_ROW);
      const col = i % HOUSES_PER_ROW;
      const x = 100 + col * HOUSE_SPACING;
      const y = streetY - 30 - row * ROW_HEIGHT;
      houses.push({
        x,
        y,
        hasNightLight: Math.random() < chance,
        collected: false,
      });
    }
    return houses;
  }
}

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 800;
  private height = 600;
  private last = 0;
  private running = false;

  // Gameplay state
  private timerSeconds = 120; // 2 minute night
  private timeLeft = this.timerSeconds;
  private teeth = 0;
  private sceneIndex = 0;
  private sceneGenerator = new SceneGenerator();
  private isTransitioning = false;
  private isEnding = false;

  private x = 100;
  private y = 300;
  private speed = 180; // px per second

  private keys = new Set<string>();

  private houses: Array<{
    x: number;
    y: number;
    hasNightLight: boolean;
    collected: boolean;
  }> = [];

  // street/cart layout
  private streetY = 380;
  private streetHeight = 220;
  private cart = {
    x: 40,
    y: this.streetY + this.streetHeight / 2,
    w: 48,
    h: 30,
    speed: 420,
    moving: false,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context not available");
    this.ctx = ctx;

    this.resize();

    this.setListeners();

    this.initHouses();
    // help message
    this.initOverlay();
  }

  private setListeners() {
    window.addEventListener("resize", () => this.resize());

    window.addEventListener("keydown", (e) => this.keys.add(e.key));
    window.addEventListener("keyup", (e) => this.keys.delete(e.key));

    // if user begins playing, clear overlay immediately (signal via RxJS)
    window.addEventListener("keydown", () => {
      clearOverlay();
    });

    // add one-time subscription to start running when overlay cleared
    const startSub = overlayClear$.subscribe(() => {
      this.running = true;
      startSub.unsubscribe();
    });
  }

  private initHouses() {
    this.houses = this.sceneGenerator.generate(
      this.sceneIndex,
      this.width,
      this.streetY
    );
  }

  private initOverlay() {
    const overlay = document.getElementById("overlay");
    if (overlay) {
      overlay.innerHTML = `<div class="help">- Move: Arrow keys<br>— Collect: Spacebar (when touching a lit window)<br> — Proceed: Move to the cart and press Spacebar</div>`;
    }

    // clear overlay when signaled via RxJS
    overlayClear$.subscribe(() => {
      if (this.running && overlay) {
        overlay.innerHTML = "";
      }
    });
  }

  start() {
    // set timer for custom event to clear overlay after few seconds
    setTimeout(() => {
      clearOverlay();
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

    // Collect teeth when touching a house and pressing Spacebar (no Enter)
    const spacePressed =
      this.keys.has(" ") || this.keys.has("Space") || this.keys.has("Spacebar");
    if (spacePressed && !this.isTransitioning && !this.isEnding) {
      for (const h of this.houses) {
        if (!h.collected && h.hasNightLight) {
          if (
            this.circleRectCollision(
              this.x,
              this.y,
              12,
              h.x - 20,
              h.y - 40,
              40,
              40
            )
          ) {
            h.collected = true;
            this.teeth += 1;
            // debounce
            this.keys.delete(" ");
            this.keys.delete("Space");
            this.keys.delete("Spacebar");
            break;
          }
        }
      }

      // If touching cart and pressing Spacebar, start scene transition
      if (
        this.circleRectCollision(
          this.x,
          this.y,
          12,
          this.cart.x,
          this.cart.y - this.cart.h / 2,
          this.cart.w,
          this.cart.h
        )
      ) {
        // start cart moving left to transition
        this.isTransitioning = true;
        this.cart.moving = true;
        // debounce
        this.keys.delete(" ");
        this.keys.delete("Space");
        this.keys.delete("Spacebar");
      }
    }

    // Advance cart if moving (either transition or end)
    if (this.cart.moving) {
      this.cart.x -= this.cart.speed * dt;
      // when cart fully off-screen, either transition scene or end night
      if (this.cart.x + this.cart.w < 0) {
        if (this.isEnding) {
          this.endNight();
          return;
        }
        if (this.isTransitioning) {
          // prepare next scene
          this.sceneIndex += 1;
          this.houses = this.sceneGenerator.generate(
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

  // circle-rect collision helper
  private circleRectCollision(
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

  private endNight() {
    this.running = false;
    // Compute earnings
    const earnings = this.calculateEarnings(this.teeth);
    const overlay = document.getElementById("overlay");
    if (overlay) {
      overlay.innerHTML = `<div class="results">Night over — Teeth: ${
        this.teeth
      } — Earnings: $${earnings.toFixed(2)}</div>`;
    }
  }

  private calculateEarnings(teeth: number) {
    if (teeth <= 5) return teeth * 0.1;
    if (teeth <= 10) return teeth * 0.22;
    return teeth * 0.5;
  }

  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Background sky
    ctx.fillStyle = "#0b2a4a";
    ctx.fillRect(0, 0, this.width, this.height);

    // Street
    ctx.fillStyle = "#3a3a3a";
    ctx.fillRect(0, this.streetY, this.width, this.streetHeight);

    // Houses
    for (const h of this.houses) {
      // house body
      ctx.fillStyle = h.collected ? "#2d2d2d" : "#8b5e3c";
      ctx.fillRect(h.x - 20, h.y - 40, 40, 40);

      // window
      ctx.fillStyle = h.hasNightLight && !h.collected ? "#ffd86b" : "#222";
      ctx.fillRect(h.x - 10, h.y - 30, 20, 15);
    }

    // Player (simple circle)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(this.x, this.y, 12, 0, Math.PI * 2);
    ctx.fill();

    // Cart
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

    // HUD
    ctx.fillStyle = "#fff";
    ctx.font = "16px sans-serif";
    ctx.fillText(`Time: ${Math.ceil(this.timeLeft)}s`, 10, 20);
    ctx.fillText(`Teeth: ${this.teeth}`, 10, 40);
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
