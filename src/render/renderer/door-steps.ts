/** How far open a door is (0 shut … 1 open), and where it is heading. */
export interface DoorSwing {
  now: number;
  target: number;
}

/** Moves every door one step toward its target; returns how far open each moved door now is. */
export function stepDoors(
  doors: ReadonlyMap<string, DoorSwing>,
  step: number,
): Map<string, number> {
  const moved = new Map<string, number>();
  for (const [id, s] of doors) {
    if (s.now === s.target) continue;
    s.now = s.target > s.now ? Math.min(s.target, s.now + step) : Math.max(s.target, s.now - step);
    moved.set(id, s.now);
  }
  return moved;
}
