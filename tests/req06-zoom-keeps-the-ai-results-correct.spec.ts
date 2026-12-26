import { attachScreenshot, expect, test } from '../src/fixtures';
import type { Viewport } from '../src/pages/viewport';
import { distance, similarity } from '../src/support/geometry';
import { ZOOM_TARGET } from '../src/test-data';

test.describe('REQ 06: Zoom keeps the AI results correct', { tag: ['@REQ-06', '@severity-high'] }, () => {
  let lcc: Viewport;

  test.beforeEach(async ({ aiViewer }) => {
    lcc = await aiViewer.viewport('LCC');
    await lcc.waitForAi();
  });

  test('AC1: at zoom 0.60 the findings and the score stay the same', async () => {
    const before = await lcc.ai();
    expect(before.findings, 'findings before zooming').not.toBeNull();
    expect(before.caseScore, 'case score before zooming').not.toBeNull();

    await lcc.setZoom(ZOOM_TARGET);
    expect(Number(await lcc.zoom())).toBeCloseTo(Number(ZOOM_TARGET), 2);
    await attachScreenshot('LCC at zoom 0.60, before panning', lcc);
    // At this zoom the two AI lines are pushed against the edge and drawn over each other, so pan as a user would.
    const after = await lcc.panUntilAiTextReadable();
    await attachScreenshot('LCC at zoom 0.60, panned to the AI text', lcc);

    expect(after.findings, `findings in "${after.text.trim()}"`).toBe(before.findings);
    expect(after.caseScore, `case score in "${after.text.trim()}"`).toBe(before.caseScore);
  });

  test('AC2: at zoom 0.60 the circle stays over the same area of the breast', async () => {
    const before = await lcc.ai();
    expect(before.marks, 'red circles before zooming').toHaveLength(1);
    const mark = before.marks[0];
    // Compare the tissue inside the circle, not the circle itself.
    const radius = mark.radius * 0.7;
    const tissueBefore = await lcc.tissue(mark.centre, radius);
    const startZoom = Number(await lcc.zoom());

    await lcc.setZoom(ZOOM_TARGET);
    await attachScreenshot('LCC at zoom 0.60, before panning', lcc);
    // At this zoom the circle moves out of view, so pan to it as a user would.
    await lcc.panToCircle();
    const after = await lcc.ai();
    await attachScreenshot('LCC at zoom 0.60, panned to the circle', lcc);

    expect(after.marks, 'red circles after zooming').toHaveLength(1);
    const scale = Number(ZOOM_TARGET) / startZoom;
    const tissueAfter = await lcc.tissue(after.marks[0].centre, radius * scale);
    expect(similarity(tissueBefore, tissueAfter), 'similarity of the tissue inside the circle (1 = identical)').toBeGreaterThan(0.9);
  });

  test('AC3: returning to the starting zoom puts the circle back in its original position', async () => {
    const before = await lcc.ai();
    expect(before.marks, 'red circles before zooming').toHaveLength(1);
    const startZoom = await lcc.zoom();

    await lcc.setZoom(ZOOM_TARGET);
    await lcc.setZoom(startZoom);
    expect(Number(await lcc.zoom())).toBeCloseTo(Number(startZoom), 4);
    const after = await lcc.ai();
    await attachScreenshot('LCC back at the starting zoom', lcc);

    expect(after.marks, 'red circles after zooming back').toHaveLength(1);
    expect(distance(after.marks[0].centre, before.marks[0].centre), 'pixels the circle moved').toBeLessThanOrEqual(2);
  });
});
