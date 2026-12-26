import { attachScreenshot, expect, test } from '../src/fixtures';
import type { Viewport } from '../src/pages/viewport';
import { distance } from '../src/support/geometry';
import { AI_MAMMOGRAM } from '../src/test-data';

const active = /\bactive\b/;

test.describe('REQ 07: Hidden AI markings are obvious', { tag: ['@REQ-07', '@severity-high'] }, () => {
  let lcc: Viewport;

  test.beforeEach(async ({ aiViewer }) => {
    lcc = await aiViewer.viewport('LCC');
    await lcc.waitForAi();
  });

  async function hide(viewport: Viewport): Promise<void> {
    await viewport.toggleMeasurements();
    await expect(viewport.measurementsButton).not.toHaveClass(active);
    expect((await viewport.ai()).visible, 'the AI layer is hidden').toBe(false);
  }

  test('AC1: after hiding the AI markings, text on or next to the image says they are hidden', async () => {
    test.fail(true, 'Documented patient safety finding: nothing but the button colour shows the markings are hidden');
    await hide(lcc);
    await attachScreenshot('LCC with AI markings hidden', lcc);

    const shownText = `${await lcc.overlayText()}\n${await lcc.root.innerText()}`;
    expect(shownText).toMatch(/hidden|not shown|switched off|turned off/i);
  });

  test('AC2: showing the AI markings again brings back the same circle, findings and score', async () => {
    const before = await lcc.ai();
    expect(before.marks, 'red circles before hiding').toHaveLength(1);

    await hide(lcc);
    await lcc.toggleMeasurements();
    await expect(lcc.measurementsButton).toHaveClass(active);
    const after = await lcc.ai();
    await attachScreenshot('LCC with AI markings shown again', lcc);

    expect(after.visible, 'the AI layer is shown').toBe(true);
    expect(after.findings).toBe(before.findings);
    expect(after.caseScore).toBe(before.caseScore);
    expect(after.marks, 'red circles after showing').toHaveLength(1);
    expect(distance(after.marks[0].centre, before.marks[0].centre), 'pixels the circle moved').toBeLessThanOrEqual(2);
  });

  test('AC3: hiding the markings on the LCC image leaves the RCC results visible', async ({ aiViewer }) => {
    const rcc = await aiViewer.viewport('RCC');
    await rcc.waitForAi();

    await hide(lcc);
    const ai = await rcc.ai();
    await attachScreenshot('RCC while LCC markings are hidden', rcc);

    expect(ai.visible, 'the RCC AI layer is shown').toBe(true);
    expect(ai.findings).toBe(AI_MAMMOGRAM.ai.RCC.findings);
    expect(ai.caseScore).toBe(AI_MAMMOGRAM.ai.caseScore);
  });
});
