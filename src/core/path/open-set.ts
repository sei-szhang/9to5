/**
 * Allocation-free binary min-heap for A*. Entries are (f, h, cell index) stored in parallel
 * typed arrays and ordered by lower f, then lower h, then lower index (deterministic ties).
 * Stale entries are allowed (lazy deletion); the caller skips closed cells.
 */
export class OpenSet {
  private f: Float64Array;
  private h: Float64Array;
  private cell: Int32Array;
  private count = 0;

  constructor(initialCapacity = 1024) {
    this.f = new Float64Array(initialCapacity);
    this.h = new Float64Array(initialCapacity);
    this.cell = new Int32Array(initialCapacity);
  }

  /** Number of queued entries. */
  get size(): number {
    return this.count;
  }

  /** Removes every entry (keeps the allocated capacity). */
  clear(): void {
    this.count = 0;
  }

  /** Queues a cell with its scores. */
  push(index: number, f: number, h: number): void {
    if (this.count === this.cell.length) this.grow();
    let i = this.count;
    this.count += 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.before(f, h, index, parent)) break;
      this.move(parent, i);
      i = parent;
    }
    this.set(i, f, h, index);
  }

  /** Removes the best entry and returns its cell index, or −1 when empty. */
  pop(): number {
    if (this.count === 0) return -1;
    const top = this.cell[0] ?? -1;
    this.count -= 1;
    if (this.count > 0) this.siftDownLast();
    return top;
  }

  /** Moves the last entry to the root position and restores heap order. */
  private siftDownLast(): void {
    const n = this.count;
    const f = this.f[n] ?? 0;
    const h = this.h[n] ?? 0;
    const index = this.cell[n] ?? 0;
    let i = 0;
    for (;;) {
      const left = 2 * i + 1;
      if (left >= n) break;
      const right = left + 1;
      const child = right < n && this.lessAt(right, left) ? right : left;
      if (!this.entryBefore(child, f, h, index)) break;
      this.move(child, i);
      i = child;
    }
    this.set(i, f, h, index);
  }

  /** True when (f, h, index) sorts before the entry at slot `j`. */
  private before(f: number, h: number, index: number, j: number): boolean {
    const fj = this.f[j] ?? 0;
    if (f !== fj) return f < fj;
    const hj = this.h[j] ?? 0;
    if (h !== hj) return h < hj;
    return index < (this.cell[j] ?? 0);
  }

  /** True when the entry at slot `j` sorts before (f, h, index). */
  private entryBefore(j: number, f: number, h: number, index: number): boolean {
    const fj = this.f[j] ?? 0;
    if (fj !== f) return fj < f;
    const hj = this.h[j] ?? 0;
    if (hj !== h) return hj < h;
    return (this.cell[j] ?? 0) < index;
  }

  private lessAt(a: number, b: number): boolean {
    return this.before(this.f[a] ?? 0, this.h[a] ?? 0, this.cell[a] ?? 0, b);
  }

  private move(from: number, to: number): void {
    this.set(to, this.f[from] ?? 0, this.h[from] ?? 0, this.cell[from] ?? 0);
  }

  private set(i: number, f: number, h: number, index: number): void {
    this.f[i] = f;
    this.h[i] = h;
    this.cell[i] = index;
  }

  private grow(): void {
    const capacity = this.cell.length * 2;
    const f = new Float64Array(capacity);
    const h = new Float64Array(capacity);
    const cell = new Int32Array(capacity);
    f.set(this.f);
    h.set(this.h);
    cell.set(this.cell);
    this.f = f;
    this.h = h;
    this.cell = cell;
  }
}
