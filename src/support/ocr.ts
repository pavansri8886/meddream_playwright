import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { createWorker, PSM, type Worker } from 'tesseract.js';

export interface OcrLine {
  text: string;
  box: { x0: number; y0: number; x1: number; y1: number };
}

export interface OcrResult {
  text: string;
  lines: OcrLine[];
}

// Wrapper around Tesseract. One instance per Playwright worker (see fixtures.ts).
export class Ocr {
  constructor(private readonly worker: Worker) {}

  static async create(): Promise<Ocr> {
    const cachePath = path.resolve(__dirname, '../../.cache/tesseract');
    // tesseract.js doesn't create this folder itself, and downloads the model every run without it
    mkdirSync(cachePath, { recursive: true });
    return new Ocr(await createWorker('eng', 1, { cachePath }));
  }

  async read(png: Buffer, options: { singleLine?: boolean; allowedChars?: string } = {}): Promise<OcrResult> {
    await this.worker.setParameters({
      tessedit_pageseg_mode: options.singleLine ? PSM.SINGLE_LINE : PSM.SPARSE_TEXT,
      tessedit_char_whitelist: options.allowedChars ?? '',
      user_defined_dpi: '300',
    });
    const { data } = await this.worker.recognize(png, {}, { text: true, blocks: true });

    const lines: OcrLine[] = [];
    for (const block of data.blocks ?? []) {
      for (const paragraph of block.paragraphs) {
        for (const line of paragraph.lines) {
          lines.push({ text: line.text.trim(), box: line.bbox });
        }
      }
    }
    return { text: data.text, lines };
  }

  async close(): Promise<void> {
    await this.worker.terminate();
  }
}
