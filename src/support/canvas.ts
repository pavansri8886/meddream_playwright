// These functions run inside the browser (passed to page.evaluate), so each one
// has to be self-contained.
//
// Each viewport in the viewer is a stack of 2D canvases:
//   render-layer        the image itself
//   labels-layer        patient details, view name, zoom (white text)
//   measurements-layer  AI results: orange text and the red circle
//
// "Show/Hide Measurements" hides measurements-layer with CSS but keeps its pixels,
// so we also need to check that the layer is visible.

// 'labels' = white text, plus the dark text in the green box used for a second study's date
export type Color = 'white' | 'orange' | 'red' | 'labels';

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Spot {
  pixels: number;
  box: Box;
}

export interface ColorScan {
  visible: boolean;
  width: number;
  height: number;
  box: Box | null;
  spots: Spot[];
}

interface LayerArgs {
  container: string;
  layer: string;
}

// True when no viewport is still loading and every viewport has its labels drawn
export function isReady(): boolean {
  const spinners = [...document.querySelectorAll<HTMLElement>('.viewport-loader')];
  if (spinners.some((spinner) => spinner.offsetParent !== null)) return false;

  const layers = [...document.querySelectorAll<HTMLCanvasElement>('.grid-viewport-container canvas.labels-layer')];
  if (layers.length === 0) return false;
  return layers.every((canvas) => {
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    return pixels.some((value, i) => i % 4 === 3 && value > 0);
  });
}

export function hasPixels({ container, layer }: LayerArgs): boolean {
  const canvas = document.querySelector<HTMLCanvasElement>(`${container} canvas.${layer}`);
  if (!canvas) return false;
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
  return pixels.some((value, i) => i % 4 === 3 && value > 0);
}

// Returns a black-on-white, scaled-up PNG of the text in one colour, ready for OCR
export function toOcrImage({ container, layer, color, scale, region }: LayerArgs & { color: Color; scale: number; region?: Region }): string {
  const source = document.querySelector<HTMLCanvasElement>(`${container} canvas.${layer}`)!;
  const area = region ?? { x: 0, y: 0, width: source.width, height: source.height };
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(area.width * scale);
  canvas.height = Math.round(area.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = image.data;

  // Find the green box first (only needed for 'labels')
  const green = { x0: Infinity, y0: Infinity, x1: -1, y1: -1 };
  if (color === 'labels') {
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] > 128 && px[i + 1] > 150 && px[i] < 120 && px[i + 2] < 120) {
        const x = (i / 4) % canvas.width;
        const y = Math.floor(i / 4 / canvas.width);
        green.x0 = Math.min(green.x0, x);
        green.y0 = Math.min(green.y0, y);
        green.x1 = Math.max(green.x1, x);
        green.y1 = Math.max(green.y1, y);
      }
    }
  }

  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]];
    const x = (i / 4) % canvas.width;
    const y = Math.floor(i / 4 / canvas.width);
    const isWhite = r > 150 && g > 150 && b > 150;
    const isDarkInGreenBox = r < 100 && g < 100 && b < 100 && x >= green.x0 && x <= green.x1 && y >= green.y0 && y <= green.y1;

    let isText = false;
    if (color === 'white') isText = isWhite;
    if (color === 'labels') isText = isWhite || isDarkInGreenBox;
    if (color === 'orange') isText = r > 180 && g > 90 && g < 210 && b < 90;
    if (color === 'red') isText = r > 180 && g < 80 && b < 80;

    const value = a > 128 && isText ? 0 : 255;
    px[i] = px[i + 1] = px[i + 2] = value;
    px[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

// Finds the pixels of one colour and groups touching pixels into spots (flood fill)
export function findColor({ container, layer, color }: LayerArgs & { color: 'orange' | 'red' }): ColorScan {
  const canvas = document.querySelector<HTMLCanvasElement>(`${container} canvas.${layer}`)!;
  const { width, height } = canvas;
  const px = canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
  const visible = canvas.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });

  const isMatch = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const [r, g, b, a] = [px[p * 4], px[p * 4 + 1], px[p * 4 + 2], px[p * 4 + 3]];
    const matches = color === 'red' ? r > 180 && g < 80 && b < 80 : r > 180 && g > 90 && g < 210 && b < 90;
    isMatch[p] = a > 128 && matches ? 1 : 0;
  }

  const spots: Spot[] = [];
  const seen = new Uint8Array(width * height);
  for (let start = 0; start < width * height; start++) {
    if (!isMatch[start] || seen[start]) continue;

    const spot: Spot = { pixels: 0, box: { x0: width, y0: height, x1: 0, y1: 0 } };
    const todo = [start];
    seen[start] = 1;
    while (todo.length > 0) {
      const p = todo.pop()!;
      const x = p % width;
      const y = Math.floor(p / width);
      spot.pixels++;
      spot.box.x0 = Math.min(spot.box.x0, x);
      spot.box.y0 = Math.min(spot.box.y0, y);
      spot.box.x1 = Math.max(spot.box.x1, x);
      spot.box.y1 = Math.max(spot.box.y1, y);

      // Check the 8 pixels around this one
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const n = ny * width + nx;
          if (isMatch[n] && !seen[n]) {
            seen[n] = 1;
            todo.push(n);
          }
        }
      }
    }
    spots.push(spot);
  }

  // One box around all spots
  let box: Box | null = null;
  for (const spot of spots) {
    box = box
      ? { x0: Math.min(box.x0, spot.box.x0), y0: Math.min(box.y0, spot.box.y0), x1: Math.max(box.x1, spot.box.x1), y1: Math.max(box.y1, spot.box.y1) }
      : { ...spot.box };
  }
  return { visible, width, height, box, spots };
}

// Brightness values of the image (no overlays) in a square around a point, resized to size x size
export function getPatch({ container, x, y, radius, size }: { container: string; x: number; y: number; radius: number; size: number }): number[] {
  const source = document.querySelector<HTMLCanvasElement>(`${container} canvas.render-layer`)!;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, x - radius, y - radius, radius * 2, radius * 2, 0, 0, size, size);
  const px = ctx.getImageData(0, 0, size, size).data;

  const values: number[] = [];
  for (let i = 0; i < px.length; i += 4) {
    values.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
  }
  return values;
}

// Waits two animation frames, so the canvases show the latest state
export function waitForRedraw(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}
