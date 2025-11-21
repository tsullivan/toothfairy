export interface House {
  x: number;
  y: number;
  hasNightLight: boolean;
  collected: boolean;
}

export function generateScene(sceneIndex: number, width: number, streetY: number): House[] {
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

  const houses: House[] = [];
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
