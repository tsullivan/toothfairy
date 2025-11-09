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

  private x = 100;
  private y = 300;
  private speed = 180; // px per second

  private keys = new Set<string>();

  private houses: { x: number; y: number; hasNightLight: boolean; collected: boolean }[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context not available");
    this.ctx = ctx;

    this.resize();
    window.addEventListener("resize", () => this.resize());

    window.addEventListener("keydown", (e) => this.keys.add(e.key));
    window.addEventListener("keyup", (e) => this.keys.delete(e.key));

    this.initHouses();
  }

  private initHouses() {
    // Create some houses along the street with random nightlights
    for (let i = 0; i < 10; i++) {
      this.houses.push({ x: 150 + i * 60, y: 350, hasNightLight: Math.random() > 0.6, collected: false });
    }
  }

  start() {
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  private frame(ts: number) {
    const dt = (ts - this.last) / 1000;
    this.last = ts;

    if (this.running) {
      this.update(dt);
      this.render();
      requestAnimationFrame((t) => this.frame(t));
    }
  }

  private update(dt: number) {
    // Timer
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.endNight();
      return;
    }

    // Movement
    if (this.keys.has("ArrowLeft") || this.keys.has("a")) this.x -= this.speed * dt;
    if (this.keys.has("ArrowRight") || this.keys.has("d")) this.x += this.speed * dt;
    if (this.keys.has("ArrowUp") || this.keys.has("w")) this.y -= this.speed * dt;
    if (this.keys.has("ArrowDown") || this.keys.has("s")) this.y += this.speed * dt;

    // Clamp
    this.x = Math.max(0, Math.min(this.width, this.x));
    this.y = Math.max(0, Math.min(this.height, this.y));

    // Collect teeth when near a house and pressing space
    if (this.keys.has(" ") || this.keys.has("Space") || this.keys.has("Enter")) {
      for (const h of this.houses) {
        if (!h.collected && h.hasNightLight) {
          const dx = this.x - h.x;
          const dy = this.y - h.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 40) {
            h.collected = true;
            this.teeth += 1;
            // simple debounce so one long space press doesn't collect many
            this.keys.delete(" ");
            this.keys.delete("Space");
            this.keys.delete("Enter");
            break;
          }
        }
      }
    }
  }

  private endNight() {
    this.running = false;
    // Compute earnings
    const earnings = this.calculateEarnings(this.teeth);
    const overlay = document.getElementById("overlay");
    if (overlay) {
      overlay.innerHTML = `<div class="results">Night over — Teeth: ${this.teeth} — Earnings: $${earnings.toFixed(2)}</div>`;
    }
  }

  private calculateEarnings(teeth: number) {
    if (teeth <= 5) return teeth * 0.10;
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
    ctx.fillRect(0, 380, this.width, 220);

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
  }
}
