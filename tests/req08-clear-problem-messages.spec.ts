import { attachScreenshot, expect, test } from '../src/fixtures';
import type { ViewerPage } from '../src/pages/viewer.page';
import { AI_MAMMOGRAM } from '../src/test-data';

// Runs in the "viewer-webgl-off" project, where WebGL is turned off and the viewer cannot show images
test.describe('REQ 08: Clear problem messages', { tag: ['@REQ-08', '@severity-medium'] }, () => {
  let viewer: ViewerPage;

  test.beforeEach(async ({ studyList }) => {
    viewer = await studyList.openStudy(AI_MAMMOGRAM.uid);
    await expect(viewer.toasts.first(), 'a message appears').toBeVisible({ timeout: 60_000 });
  });

  test('AC1: a message tells the user that the image may not display correctly', async () => {
    test.fail(true, 'Documented finding: the message names the technical cause, not the effect on the image');
    await attachScreenshot('message', viewer.page);

    await expect(viewer.toasts.first()).toHaveText(/image.*(display|shown|incomplete|correct)|(display|show).*image/i);
  });

  test('AC2: after the message closes, it can still be read in the notifications', async () => {
    const message = (await viewer.toasts.first().innerText()).split('\n')[0].trim();
    expect(message).not.toBe('');

    await expect(viewer.toasts, 'the message closes by itself').toHaveCount(0, { timeout: 30_000 });
    await viewer.openNotifications();
    await attachScreenshot('notifications', viewer.page);

    await expect(viewer.notificationPanel).toContainText(message);
  });
});
