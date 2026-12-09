// wobble-microglyph-bake.js
// Offscreen canvas baker & runtime renderer for King Wobble Arm B dense microglyph sprites.
// Bakes 8,732+ glyph cells once into an offscreen canvas so gameplay draw calls are a single drawImage().

export class WobbleMicroglyphCache {
  /**
   * @param {Object} options
   * @param {number} [options.cellSize=6] - Pixel size per ASCII microglyph cell in baked canvas
   * @param {number} [options.tintAlpha=0.45] - Cell backing alpha (0.0 to 1.0); ~0.35-0.52 recommended
   * @param {string} [options.fontFamily='monospace']
   */
  constructor(options = {}) {
    this.cellSize = options.cellSize ?? 6;
    this.tintAlpha = options.tintAlpha ?? 0.45;
    this.fontFamily = options.fontFamily ?? 'monospace';
    this.cache = new Map();
  }

  /**
   * Bakes a single sprite definition { w, h, g, c } into an offscreen HTMLCanvasElement.
   * @param {string} key
   * @param {{ w: number, h: number, g: string, c: string[] }} spr
   * @param {{ tintAlpha?: number, cellSize?: number }} [overrides]
   * @returns {HTMLCanvasElement}
   */
  bake(key, spr, overrides = {}) {
    const cell = overrides.cellSize ?? this.cellSize;
    const alpha = overrides.tintAlpha ?? this.tintAlpha;
    const w = spr.w;
    const h = spr.h;

    const canvas = document.createElement('canvas');
    canvas.width = w * cell;
    canvas.height = h * cell;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.font = `bold ${Math.max(4, Math.floor(cell * 0.94))}px ${this.fontFamily}`;
    ctx.textBaseline = 'top';

    const g = spr.g;
    const c = spr.c || [];

    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      const py = y * cell;
      for (let x = 0; x < w; x++) {
        const idx = rowOff + x;
        const ch = g[idx];
        if (!ch || ch === ' ') continue;

        const col = c[idx] || '#ffffff';
        const px = x * cell;

        if (alpha > 0) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = col;
          ctx.fillRect(px, py, cell + 0.35, cell + 0.35);
          ctx.restore();
        }

        ctx.fillStyle = col;
        ctx.fillText(ch, px, py);
      }
    }

    this.cache.set(key, canvas);
    return canvas;
  }

  /**
   * Bakes an entire sprite dictionary (e.g., ARM_B_SPRITES) up front.
   * @param {Record<string, { w: number, h: number, g: string, c: string[] }>} spriteMap
   */
  bakeAll(spriteMap) {
    for (const [key, spr] of Object.entries(spriteMap)) {
      this.bake(key, spr);
    }
    return this.cache;
  }

  /**
   * Draws a baked sprite onto the live game canvas at world/screen coordinates.
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} key
   * @param {number} dx
   * @param {number} dy
   * @param {number} [dw]
   * @param {number} [dh]
   * @param {boolean} [flipX=false]
   */
  draw(ctx, key, dx, dy, dw, dh, flipX = false) {
    const baked = this.cache.get(key);
    if (!baked) return;

    const targetW = dw ?? baked.width;
    const targetH = dh ?? baked.height;

    if (!flipX) {
      ctx.drawImage(baked, dx, dy, targetW, targetH);
      return;
    }

    ctx.save();
    ctx.translate(dx + targetW, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(baked, 0, 0, targetW, targetH);
    ctx.restore();
  }
}
