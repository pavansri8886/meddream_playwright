import { expect, type Locator, type Page } from '@playwright/test';
import { isReady } from '../support/canvas';
import type { Ocr } from '../support/ocr';
import { Viewport } from './viewport';

export interface StudyHeader {
  marker: string;
  date: string;
  modality: string;
  description: string;
  text: string;
}

// The viewer tab (view.html)
export class ViewerPage {
  readonly studyBar: Locator;
  readonly studyHeaders: Locator;
  readonly toasts: Locator;
  readonly notificationPanel: Locator;

  constructor(
    readonly page: Page,
    readonly ocr: Ocr,
  ) {
    this.studyBar = page.getByTestId('thumbnails-toolbar');
    this.studyHeaders = page.getByTestId('horizontal-study-header');
    this.toasts = page.locator('.instant-notifications .notification-message');
    this.notificationPanel = page.locator('.notifications-toolbox');
  }

  // The demo can be slow, so this waits up to 150 s
  async waitUntilReady(): Promise<void> {
    await this.page.waitForFunction(isReady, undefined, { polling: 500, timeout: 150_000 });
  }

  async viewports(): Promise<Viewport[]> {
    const ids = await this.page.locator('.grid-viewport-container:has(.image-viewport)').evaluateAll((els) => els.map((el) => el.id));
    return ids.map((id) => new Viewport(this, id));
  }

  // Finds a viewport by the view name drawn on the image, e.g. "BTO LCC"
  async viewport(view: 'LCC' | 'RCC'): Promise<Viewport> {
    for (const viewport of await this.viewports()) {
      const text = await viewport.overlayText();
      if (text.includes(view)) return viewport;
    }
    throw new Error(`No viewport shows the ${view} image`);
  }

  async activeViewport(): Promise<Viewport> {
    const id = await this.page.locator('.grid-viewport-container.active').getAttribute('id');
    if (!id) throw new Error('No active viewport');
    return new Viewport(this, id);
  }

  async readStudyHeaders(): Promise<StudyHeader[]> {
    return this.studyHeaders.evaluateAll((headers) =>
      headers.map((header) => {
        const part = (id: string) => header.querySelector<HTMLElement>(`[data-testid="${id}"]`)?.innerText.trim() ?? '';
        return {
          marker: part('horizontal-study-marker'),
          date: part('study-header-date'),
          modality: part('horizontal-study-modality'),
          description: part('horizontal-study-description'),
          text: (header as HTMLElement).innerText.replace(/\s+/g, ' ').trim(),
        };
      }),
    );
  }

  // Double-clicking a series thumbnail shows it in the active viewport
  async showSeries(studyUid: string, seriesLabel: string): Promise<void> {
    await this.page
      .locator(`[data-testid^="instance-component-${studyUid}__"]`)
      .filter({ has: this.page.getByTestId('series-description').getByText(seriesLabel, { exact: true }) })
      .dblclick();
  }

  async selectPanTool(): Promise<void> {
    await this.page.getByTitle('Pan (T)', { exact: true }).click();
  }

  async openNotifications(): Promise<void> {
    await this.page.getByTitle('Notifications', { exact: true }).click();
    await expect(this.notificationPanel).toBeVisible();
  }
}
