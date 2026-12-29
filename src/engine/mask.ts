/**
 * A coarse record of where a veil has been lifted. It is deliberately a grid:
 * coverage checks happen several times per finger movement, so sampling a
 * small bitmap is both accurate enough and much cheaper than reading pixels
 * back from the canvas.
 */
export class CoverageMask {
  readonly cols: number;
  readonly rows: number;
  readonly cells: Uint8Array;

  constructor(cols = 96, rows = 150) {
    this.cols = cols;
    this.rows = rows;
    this.cells = new Uint8Array(cols * rows);
  }

  clear(): void {
    this.cells.fill(0);
  }

  /** Mark every cell whose centre lies inside the pixel-space circle. */
  markDisk(cx: number, cy: number, radius: number, width: number, height: number): void {
    if (radius <= 0 || width <= 0 || height <= 0) return;
    const cellW = width / this.cols;
    const cellH = height / this.rows;
    const minCol = Math.max(0, Math.floor((cx - radius) / cellW));
    const maxCol = Math.min(this.cols - 1, Math.floor((cx + radius) / cellW));
    const minRow = Math.max(0, Math.floor((cy - radius) / cellH));
    const maxRow = Math.min(this.rows - 1, Math.floor((cy + radius) / cellH));
    const radiusSq = radius * radius;
    for (let row = minRow; row <= maxRow; row += 1) {
      const py = (row + 0.5) * cellH;
      for (let col = minCol; col <= maxCol; col += 1) {
        const px = (col + 0.5) * cellW;
        const dx = px - cx;
        const dy = py - cy;
        if (dx * dx + dy * dy <= radiusSq) this.cells[row * this.cols + col] = 1;
      }
    }
  }

  open(xNorm: number, yNorm: number): boolean {
    if (xNorm < 0 || xNorm >= 1 || yNorm < 0 || yNorm >= 1) return false;
    const col = Math.min(this.cols - 1, Math.floor(xNorm * this.cols));
    const row = Math.min(this.rows - 1, Math.floor(yNorm * this.rows));
    return this.cells[row * this.cols + col] === 1;
  }

  /**
   * How much of the inner canvas has been opened. The outer 6% is ignored so
   * players are not forced to scrape the very edge of a page.
   */
  coverage(inset = 0.06, samplesX = 26, samplesY = 40): number {
    const from = inset;
    const span = 1 - inset * 2;
    if (span <= 0) return 0;
    let open = 0;
    for (let row = 0; row < samplesY; row += 1) {
      const y = from + ((row + 0.5) / samplesY) * span;
      for (let col = 0; col < samplesX; col += 1) {
        const x = from + ((col + 0.5) / samplesX) * span;
        if (this.open(x, y)) open += 1;
      }
    }
    return open / (samplesX * samplesY);
  }
}
