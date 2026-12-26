import { test as base, expect as baseExpect } from '@playwright/test';
import { StudyListPage } from './pages/study-list.page';
import type { ViewerPage } from './pages/viewer.page';
import { Ocr } from './support/ocr';
import { ocrContains } from './support/text-match';
import { AI_MAMMOGRAM } from './test-data';

type TestFixtures = {
  studyList: StudyListPage;
  aiViewer: ViewerPage;
};

type WorkerFixtures = {
  ocr: Ocr;
};

export const test = base.extend<TestFixtures, WorkerFixtures>({
  // Starting Tesseract takes a few seconds, so each worker shares one
  ocr: [
    async ({}, use) => {
      const ocr = await Ocr.create();
      await use(ocr);
      await ocr.close();
    },
    { scope: 'worker' },
  ],

  studyList: async ({ page, ocr }, use) => {
    const studyList = new StudyListPage(page, ocr);
    await studyList.goto();
    await use(studyList);
  },

  // Viewer with the AI mammogram open and loaded
  aiViewer: async ({ studyList }, use) => {
    const viewer = await studyList.openStudy(AI_MAMMOGRAM.uid);
    await viewer.waitUntilReady();
    await use(viewer);
  },
});

export const expect = baseExpect.extend({
  // Checks text that was read from the image with OCR (see text-match.ts)
  toShowText(received: string, expected: string) {
    const pass = ocrContains(received, expected);
    return {
      pass,
      message: () => `Expected the image ${this.isNot ? 'not ' : ''}to show "${expected}"\nOCR read: "${received.replace(/\s+/g, ' ').trim()}"`,
    };
  },
});

export async function attachScreenshot(name: string, target: { screenshot(): Promise<Buffer> }): Promise<void> {
  await test.info().attach(name, { body: await target.screenshot(), contentType: 'image/png' });
}
