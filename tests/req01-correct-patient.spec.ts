import { attachScreenshot, expect, test } from '../src/fixtures';
import { AI_MAMMOGRAM } from '../src/test-data';

test.describe('REQ 01: Correct patient', { tag: ['@REQ-01', '@severity-high'] }, () => {
  test('AC1: the viewer shows the same patient ID and name as the selected row', async ({ studyList }) => {
    const row = await studyList.row(AI_MAMMOGRAM.uid);
    const viewer = await studyList.openStudy(AI_MAMMOGRAM.uid);
    await viewer.waitUntilReady();

    for (const viewport of await viewer.viewports()) {
      await attachScreenshot(`viewport ${viewport.id}`, viewport);
      const overlay = await viewport.overlayText();
      expect(overlay).toShowText(row.patientId);
      expect(overlay).toShowText(row.patientName);
    }
  });

  test('AC2: the viewer shows the same study date and time as the selected row', async ({ studyList }) => {
    const row = await studyList.row(AI_MAMMOGRAM.uid);
    const viewer = await studyList.openStudy(AI_MAMMOGRAM.uid);
    await viewer.waitUntilReady();

    for (const viewport of await viewer.viewports()) {
      await attachScreenshot(`viewport ${viewport.id}`, viewport);
      expect(await viewport.overlayText()).toShowText(row.dateTime);
    }
  });
});
