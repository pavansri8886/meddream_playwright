import { expect, type Locator } from '@playwright/test';
import { findColor, getPatch, hasPixels, toOcrImage, waitForRedraw, type Box, type Color, type ColorScan, type Region, type Spot } from '../support/canvas';
import type { Point } from '../support/geometry';
import type { OcrResult } from '../support/ocr';
import type { ViewerPage } from './viewer.page';

// A red circle drawn by the AI, in canvas pixels
export interface AiMark {
  centre: Point;
  radius: number;
  box: Box;
}

export interface AiOverlay {
  visible: boolean;
  text: string;
  findings: number | null;
  caseScore: number | null;
  marks: AiMark[];
}

// Canvas text is small, so it's scaled up before OCR
const OCR_SCALE = 2;

// One image area of the viewer
export class Viewport {
  readonly root: Locator;
  readonly measurementsButton: Locator;
  private readonly selector: string;

  constructor(
    private readonly viewer: ViewerPage,
    readonly id: string,
  ) {
    this.selector = `#${id}`;
    this.root = viewer.page.locator(this.selector);
    this.measurementsButton = this.root.getByTitle('Show/Hide Measurements', { exact: true });
  }

  // Labels on the image: patient details, view name, zoom
  async overlay(): Promise<OcrResult> {
    return this.viewer.ocr.read(await this.ocrImage('labels-layer', 'labels', OCR_SCALE));
  }

  async overlayText(): Promise<string> {
    return (await this.overlay()).text;
  }

  async waitForAi(): Promise<void> {
    await this.viewer.page.waitForFunction(hasPixels, { container: this.selector, layer: 'measurements-layer' }, { polling: 500, timeout: 60_000 });
  }

  async ai(): Promise<AiOverlay> {
    const red = await this.findColor('red');
    if (!red.visible) return { visible: false, text: '', findings: null, caseScore: null, marks: [] };

    // Only "Score" is matched for the case score: a small icon is sometimes drawn over "Case"
    let text = await this.readAiText(OCR_SCALE);
    let findings = numberIn(text, /Findings\D{0,5}(\d+)/i);
    let caseScore = numberIn(text, /Score\D{0,5}(\d+)/i);

    // The orange text is small and OCR sometimes misses a value. Try once more, bigger.
    if (findings === null || caseScore === null) {
      const secondRead = await this.readAiText(OCR_SCALE + 1);
      text += ' | ' + secondRead;
      findings ??= numberIn(secondRead, /Findings\D{0,5}(\d+)/i);
      caseScore ??= numberIn(secondRead, /Score\D{0,5}(\d+)/i);
    }

    const marks = red.spots.filter(isCircle).map(toMark);
    return { visible: true, text, findings, caseScore, marks };
  }

  // The number written just below a circle
  async markValue(mark: AiMark): Promise<string> {
    const below: Region = {
      x: Math.round(mark.centre.x - mark.radius * 1.2),
      y: Math.round(mark.centre.y + mark.radius * 0.7),
      width: Math.round(mark.radius * 2.4),
      height: Math.round(mark.radius * 0.9),
    };
    const png = await this.ocrImage('measurements-layer', 'red', 4, below);
    const result = await this.viewer.ocr.read(png, { singleLine: true, allowedChars: '0123456789' });
    return result.text.trim();
  }

  async toggleMeasurements(): Promise<void> {
    await this.measurementsButton.click();
    await this.viewer.page.evaluate(waitForRedraw);
  }

  // The exact zoom value, read from the zoom editor
  async zoom(): Promise<string> {
    const editor = await this.openZoomEditor();
    const value = await editor.inputValue();
    await editor.press('Escape');
    await expect(editor).toBeHidden();
    return value;
  }

  async setZoom(value: string): Promise<void> {
    const editor = await this.openZoomEditor();
    await editor.fill(value);
    await editor.press('Enter');
    await expect(editor).toBeHidden();
    await this.viewer.page.evaluate(waitForRedraw);
  }

  // After zooming in, the circle can be partly off-screen. Pan until all of it is visible.
  async panToCircle(): Promise<void> {
    for (let attempt = 0; attempt < 4; attempt++) {
      const red = await this.findColor('red');
      if (!red.visible || !red.box) throw new Error('No part of the circle is visible');

      const { x0, y0, x1, y1 } = red.box;
      const margin = 12;
      if (x0 > margin && y0 > margin && x1 < red.width - margin && y1 < red.height - margin) return;

      // Move the circle to the middle of the viewport
      await this.drag(red.width / 2 - (x0 + x1) / 2, red.height / 2 - (y0 + y1) / 2);
    }
    throw new Error('Could not pan the circle fully into view');
  }

  // After zooming in, the two lines of AI text get pushed against the edge of the viewport
  // and drawn on top of each other. Pan the image away from that edge until both values can be read.
  async panUntilAiTextReadable(): Promise<AiOverlay> {
    for (let attempt = 0; attempt < 6; attempt++) {
      const ai = await this.ai();
      if (!ai.visible) throw new Error('The AI layer is hidden');
      if (ai.findings !== null && ai.caseScore !== null) return ai;

      const orange = await this.findColor('orange');
      if (!orange.box) throw new Error('No AI text is visible');

      const edge = 12;
      let dx = 0;
      let dy = 0;
      if (orange.box.x0 <= edge) dx = 200;
      if (orange.box.x1 >= orange.width - edge) dx = -200;
      if (orange.box.y0 <= edge) dy = 200;
      if (orange.box.y1 >= orange.height - edge) dy = -200;
      if (dx === 0 && dy === 0) throw new Error(`The AI text is not at an edge but can't be read: "${ai.text}"`);

      await this.drag(dx, dy);
    }
    throw new Error('Could not make the AI text readable by panning');
  }

  // Brightness of the image (without overlays) around a point
  async tissue(centre: Point, radius: number, size = 32): Promise<number[]> {
    return this.viewer.page.evaluate(getPatch, { container: this.selector, x: centre.x, y: centre.y, radius, size });
  }

  async screenshot(): Promise<Buffer> {
    return this.root.screenshot();
  }

  // Drags the image with the Pan tool, starting from the middle of the viewport
  private async drag(dx: number, dy: number): Promise<void> {
    const area = await this.root.locator('canvas.measurements-layer').boundingBox();
    if (!area) throw new Error('The viewport is not on screen');

    // Keep the mouse inside the viewport
    const maxX = area.width / 2 - 20;
    const maxY = area.height / 2 - 20;
    dx = Math.max(-maxX, Math.min(maxX, dx));
    dy = Math.max(-maxY, Math.min(maxY, dy));

    const startX = area.x + area.width / 2;
    const startY = area.y + area.height / 2;
    await this.viewer.selectPanTool();
    await this.viewer.page.mouse.move(startX, startY);
    await this.viewer.page.mouse.down();
    await this.viewer.page.mouse.move(startX + dx, startY + dy, { steps: 15 });
    await this.viewer.page.mouse.up();
    await this.viewer.page.evaluate(waitForRedraw);
  }

  private async findColor(color: 'orange' | 'red'): Promise<ColorScan> {
    return this.viewer.page.evaluate(findColor, { container: this.selector, layer: 'measurements-layer', color });
  }

  private async ocrImage(layer: string, color: Color, scale: number, region?: Region): Promise<Buffer> {
    const dataUrl = await this.viewer.page.evaluate(toOcrImage, { container: this.selector, layer, color, scale, region });
    return Buffer.from(dataUrl.split(',')[1], 'base64');
  }

  private async readAiText(scale: number): Promise<string> {
    const result = await this.viewer.ocr.read(await this.ocrImage('measurements-layer', 'orange', scale));
    return result.text.replace(/\s+/g, ' ').trim();
  }

  // Clicking the zoom label ("Z: 0.32", bottom of the image) opens a box to type the zoom in
  private async openZoomEditor(): Promise<Locator> {
    const { text, lines } = await this.overlay();
    const canvasHeight = await this.root.locator('canvas.labels-layer').evaluate((c: HTMLCanvasElement) => c.height);

    // OCR sometimes reads the Z as 7 or 2. The window/level label (with W and /) is near it, so skip that one.
    const label = lines.find(
      (line) => line.box.y0 > canvasHeight * OCR_SCALE * 0.6 && /[Z72]\W*\d[.,]?\d\d/.test(line.text) && !/[W/]/.test(line.text),
    );
    if (!label) throw new Error(`Zoom label not found. OCR read: ${text}`);

    const area = await this.root.locator('canvas.labels-layer').boundingBox();
    if (!area) throw new Error('The viewport is not on screen');
    const x = area.x + (label.box.x0 + label.box.x1) / 2 / OCR_SCALE;
    const y = area.y + (label.box.y0 + label.box.y1) / 2 / OCR_SCALE;
    await this.viewer.page.mouse.click(x, y);

    const editor = this.root.locator('input.wl-input:visible');
    await expect(editor).toBeVisible();
    return editor;
  }
}

function numberIn(text: string, pattern: RegExp): number | null {
  const match = pattern.exec(text);
  return match ? Number(match[1]) : null;
}

// The circle is the only big, roughly square red shape. The "82" under it is much smaller.
function isCircle(spot: Spot): boolean {
  const width = spot.box.x1 - spot.box.x0 + 1;
  const height = spot.box.y1 - spot.box.y0 + 1;
  return spot.pixels >= 150 && width >= 15 && width / height > 0.75 && width / height < 1.33;
}

function toMark(spot: Spot): AiMark {
  const radius = (spot.box.x1 - spot.box.x0) / 2;
  return { centre: { x: spot.box.x0 + radius, y: spot.box.y0 + radius }, radius, box: spot.box };
}
