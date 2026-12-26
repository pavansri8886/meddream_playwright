import { attachScreenshot, expect, test } from '../src/fixtures';
import { AI_MAMMOGRAM } from '../src/test-data';

const expected = AI_MAMMOGRAM.ai;

test.describe('REQ 05: AI finding on the correct breast', { tag: ['@REQ-05', '@severity-high'] }, () => {
  test('AC1: the LCC image shows "Findings = 1", one red circle and the value 82', async ({ aiViewer }) => {
    const lcc = await aiViewer.viewport('LCC');
    await lcc.waitForAi();
    const ai = await lcc.ai();
    await attachScreenshot('LCC image', lcc);

    expect(ai.visible, 'the AI layer is shown').toBe(true);
    expect(ai.findings, `findings in "${ai.text.trim()}"`).toBe(expected.LCC.findings);
    expect(ai.marks, 'red circles').toHaveLength(1);
    expect(await lcc.markValue(ai.marks[0])).toBe(String(expected.LCC.markValue));
  });

  test('AC2: the RCC image shows "Findings = 0" and no circle', async ({ aiViewer }) => {
    const rcc = await aiViewer.viewport('RCC');
    await rcc.waitForAi();
    const ai = await rcc.ai();
    await attachScreenshot('RCC image', rcc);

    expect(ai.visible, 'the AI layer is shown').toBe(true);
    expect(ai.findings, `findings in "${ai.text.trim()}"`).toBe(expected.RCC.findings);
    expect(ai.marks, 'red circles').toHaveLength(0);
  });

  test('AC3: both images show "Case Score = 82"', async ({ aiViewer }) => {
    for (const view of ['LCC', 'RCC'] as const) {
      const viewport = await aiViewer.viewport(view);
      await viewport.waitForAi();
      const ai = await viewport.ai();
      await attachScreenshot(`${view} image`, viewport);

      expect(ai.caseScore, `${view} case score in "${ai.text.trim()}"`).toBe(expected.caseScore);
    }
  });
});
