/**
 * Dragging the puck of a grading wheel RELATIVELY (`docs/develop-pass-2026-12.md`
 * C3): the puck moves by what the hand moved, from where it was — it never
 * jumps to the press — and a fine mode moves it a quarter as far, for the
 * small tints a grade is made of.
 *
 * The puck is kept as a point of the unit disc in FLOAT between moves (the
 * stored hue and strength are whole numbers, and re-reading them at every move
 * would round a slow drag to a standstill). Pure and DOM-free.
 */

/** What the fine mode (Shift) scales a move by. */
export const FINE_FACTOR = 0.25;

export interface Puck {
  x: number;
  y: number;
}

/**
 * The puck after a move of (dx, dy) CSS px on a wheel `radiusPx` in radius,
 * held inside the disc: a hand that goes past the rim leaves the puck on it,
 * at the angle the hand points to.
 */
export function movePuck(puck: Puck, dx: number, dy: number, radiusPx: number, fine = false): Puck {
  if (!(radiusPx > 0)) return puck;
  const k = (fine ? FINE_FACTOR : 1) / radiusPx;
  const x = puck.x + dx * k;
  const y = puck.y + dy * k;
  const d = Math.hypot(x, y);
  return d > 1 ? { x: x / d, y: y / d } : { x, y };
}
