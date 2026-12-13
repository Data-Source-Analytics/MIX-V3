// MIX — flood fill (scanline, tolerance, contiguous/global)

export interface FillResult {
  mask: Uint8Array;
  bounds: { x: number; y: number; w: number; h: number } | null;
}

function match(
  data: Uint8ClampedArray,
  i: number,
  r: number,
  g: number,
  b: number,
  a: number,
  tol: number
): boolean {
  return (
    Math.abs(data[i] - r) <= tol &&
    Math.abs(data[i + 1] - g) <= tol &&
    Math.abs(data[i + 2] - b) <= tol &&
    Math.abs(data[i + 3] - a) <= tol
  );
}

export function floodFill(
  image: ImageData,
  sx: number,
  sy: number,
  target: [number, number, number, number],
  tolerance: number,
  contiguous: boolean
): FillResult {
  const { width, height, data } = image;
  const mask = new Uint8Array(width * height);
  const tol = tolerance;

  const si = (sy * width + sx) * 4;
  const tr = data[si];
  const tg = data[si + 1];
  const tb = data[si + 2];
  const ta = data[si + 3];
  const [cr, cg, cb, ca] = target;

  // If target already equals fill color and fully opaque, nothing to do
  if (tr === cr && tg === cg && tb === cb && ta === ca) {
    return { mask, bounds: null };
  }

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  const mark = (idx: number) => {
    mask[idx] = 1;
    const x = idx % width;
    const y = (idx / width) | 0;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  if (!contiguous) {
    for (let i = 0; i < width * height; i++) {
      if (match(data, i * 4, tr, tg, tb, ta, tol)) mark(i);
    }
  } else {
    const stack: number[] = [sx, sy];
    const seen = new Uint8Array(width * height);
    while (stack.length) {
      const y = stack.pop() as number;
      let x = stack.pop() as number;
      let idx = y * width + x;
      if (seen[idx]) continue;

      // walk left
      while (x >= 0 && !seen[idx] && match(data, idx * 4, tr, tg, tb, ta, tol)) {
        x--;
        idx--;
      }
      x++;
      idx++;
      let spanUp = false;
      let spanDown = false;
      while (x < width && !seen[idx] && match(data, idx * 4, tr, tg, tb, ta, tol)) {
        seen[idx] = 1;
        mark(idx);
        if (y > 0) {
          const up = idx - width;
          const upMatch = !seen[up] && match(data, up * 4, tr, tg, tb, ta, tol);
          if (upMatch && !spanUp) {
            stack.push(x, y - 1);
            spanUp = true;
          } else if (!upMatch) spanUp = false;
        }
        if (y < height - 1) {
          const down = idx + width;
          const downMatch = !seen[down] && match(data, down * 4, tr, tg, tb, ta, tol);
          if (downMatch && !spanDown) {
            stack.push(x, y + 1);
            spanDown = true;
          } else if (!downMatch) spanDown = false;
        }
        x++;
        idx++;
      }
    }
  }

  const bounds =
    maxX >= minX ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } : null;
  return { mask, bounds };
}

/** Apply fill color through a mask onto a new canvas-sized ImageData */
export function maskToImageData(
  mask: Uint8Array,
  width: number,
  height: number,
  color: [number, number, number, number]
): ImageData {
  const out = new ImageData(width, height);
  const d = out.data;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i]) {
      const j = i * 4;
      d[j] = color[0];
      d[j + 1] = color[1];
      d[j + 2] = color[2];
      d[j + 3] = color[3];
    }
  }
  return out;
}
