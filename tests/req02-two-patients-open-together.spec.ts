import { attachScreenshot, expect, test } from '../src/fixtures';
import type { StudyRow } from '../src/pages/study-list.page';
import type { ViewerPage } from '../src/pages/viewer.page';
import { AI_MAMMOGRAM, SECOND_PATIENT_MAMMOGRAM } from '../src/test-data';

// IDs like "001" can also appear inside a date, so the ID has to be a separate word
const showsPatient = (headerText: string, row: StudyRow) =>
  headerText.includes(row.patientName) || headerText.split(' ').includes(row.patientId);

test.describe('REQ 02: Two patients open together', { tag: ['@REQ-02', '@severity-high'] }, () => {
  let first: StudyRow;
  let second: StudyRow;
  let viewer: ViewerPage;

  test.beforeEach(async ({ studyList }) => {
    first = await studyList.row(AI_MAMMOGRAM.uid);
    second = await studyList.row(SECOND_PATIENT_MAMMOGRAM.uid);
    viewer = await studyList.openStudy(first.uid);
    await viewer.waitUntilReady();
    await studyList.openStudy(second.uid);
    await expect(viewer.studyHeaders).toHaveCount(2);
  });

  test('AC1: every image still shows the ID, name and date of the patient it belongs to', async () => {
    // Opening the second study does not change the images on screen: they still belong to the first patient.
    for (const viewport of await viewer.viewports()) {
      await attachScreenshot(`viewport ${viewport.id}`, viewport);
      const overlay = await viewport.overlayText();
      expect(overlay).toShowText(first.patientId);
      expect(overlay).toShowText(first.patientName);
      expect(overlay).toShowText(first.dateTime);
    }
  });

  test('AC2: in the study bar, each study has its own number and date', async () => {
    const headers = await viewer.readStudyHeaders();
    await attachScreenshot('study bar', viewer.studyBar);

    expect(headers.map((h) => h.date)).toEqual([first.dateTime.slice(0, 10), second.dateTime.slice(0, 10)]);
    expect(headers[0].marker).not.toBe('');
    expect(headers[1].marker).not.toBe('');
    expect(headers[0].marker).not.toBe(headers[1].marker);
  });

  test("AC3: an image from the second study shows the second patient's details", async () => {
    const viewport = await viewer.activeViewport();
    await viewer.showSeries(second.uid, SECOND_PATIENT_MAMMOGRAM.seriesToShow);

    await expect.poll(() => viewport.overlayText(), { timeout: 60_000, message: 'the image shows the second study' }).toShowText(second.dateTime);
    await attachScreenshot('image from the second study', viewport);
    const overlay = await viewport.overlayText();
    expect(overlay).toShowText(second.patientId);
    expect(overlay).toShowText(second.patientName);
  });

  test("AC4: in the study bar, each study shows its patient's name or ID", async () => {
    test.fail(true, 'Documented patient safety finding: the study bar shows no patient name or ID');
    const headers = await viewer.readStudyHeaders();
    await attachScreenshot('study bar', viewer.studyBar);

    expect(showsPatient(headers[0].text, first), `first study: "${headers[0].text}"`).toBe(true);
    expect(showsPatient(headers[1].text, second), `second study: "${headers[1].text}"`).toBe(true);
  });
});
