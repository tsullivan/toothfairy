export interface Cart {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  moving: boolean;
}

export function generateCart(streetY: number, streetHeight: number): Cart {
  return {
    x: 40,
    y: streetY + streetHeight / 2,
    w: 48,
    h: 30,
    speed: 420,
    moving: false,
  };
}
