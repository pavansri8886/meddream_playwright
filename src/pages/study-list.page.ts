import { expect, type Locator, type Page } from '@playwright/test';
import type { Ocr } from '../support/ocr';
import { ViewerPage } from './viewer.page';

export interface StudyRow {
  uid: string;
  patientId: string;
  patientName: string;
  accession: string;
  modality: string;
  description: string;
  dateTime: string;
}

// The study list (search.html). Filtering happens on the server: every change sends GET /search.
export class StudyListPage {
  readonly rows: Locator;
  readonly nothingFound: Locator;

  constructor(
    readonly page: Page,
    private readonly ocr: Ocr,
  ) {
    this.rows = page.locator('.list-row:not(.header):not(.empty)');
    this.nothingFound = page.locator('.list-row.empty', { hasText: 'Nothing found' });
  }

  async goto(): Promise<void> {
    await this.waitForSearch(() => this.page.goto('/'));
  }

  modalityButton(modality: string): Locator {
    return this.page.getByRole('button', { name: modality, exact: true });
  }

  descriptionFilter(): Locator {
    return this.page.locator('input[name="description"]');
  }

  searchIcon(field: 'id' | 'name' | 'accessionNumber' | 'modality' | 'description'): Locator {
    return this.page.getByTestId(`header-search-icon-${field}`);
  }

  // "All" removes the modality filter
  async clickModality(modality: string): Promise<void> {
    await this.waitForSearch(() => this.modalityButton(modality).click());
  }

  // Text filters only search when Enter is pressed. An empty value clears the filter.
  async filterByDescription(value: string): Promise<void> {
    await this.waitForSearch(async () => {
      await this.descriptionFilter().fill(value);
      await this.descriptionFilter().press('Enter');
    });
  }

  async readRows(): Promise<StudyRow[]> {
    return this.rows.evaluateAll((rows) =>
      rows.map((row) => {
        const cells = [...row.querySelectorAll<HTMLElement>(':scope > .item')].map((cell) => cell.innerText.trim());
        return {
          uid: row.querySelector<HTMLInputElement>('input[type="checkbox"]')?.value ?? '',
          patientId: cells[2],
          patientName: cells[3],
          accession: cells[4],
          modality: cells[5],
          description: cells[6],
          // Some rows show fractions of a second, the viewer doesn't
          dateTime: cells[7].replace(/\.\d+$/, ''),
        };
      }),
    );
  }

  async row(uid: string): Promise<StudyRow> {
    const row = (await this.readRows()).find((r) => r.uid === uid);
    if (!row) throw new Error(`Study ${uid} is not in the list. The demo data may have changed.`);
    return row;
  }

  // The first study opens the viewer in a new tab. Studies opened after that are added to the same tab.
  async openStudy(uid: string): Promise<ViewerPage> {
    const eyeIcon = this.page.locator(`.list-row:has(input[value="${uid}"]) .study-action-icon`);
    const viewerTab = this.page.context().pages().find((p) => p.url().includes('/view.html'));
    if (viewerTab) {
      await eyeIcon.click();
      return new ViewerPage(viewerTab, this.ocr);
    }
    const [newTab] = await Promise.all([this.page.waitForEvent('popup'), eyeIcon.click()]);
    await newTab.waitForLoadState();
    return new ViewerPage(newTab, this.ocr);
  }

  // Does something that starts a search, then waits for the list to show the server's result
  private async waitForSearch(action: () => Promise<unknown>): Promise<void> {
    const responsePromise = this.page.waitForResponse((r) => r.url().includes('/search?'));
    await action();
    const body = await (await responsePromise).json();

    if (body.studies.length === 0) {
      await expect(this.nothingFound).toBeVisible();
    } else {
      await expect(this.rows).toHaveCount(body.studies.length);
    }
  }
}
