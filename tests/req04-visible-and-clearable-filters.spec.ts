import { expect, test } from '../src/fixtures';
import type { StudyListPage } from '../src/pages/study-list.page';
import { FILTERS } from '../src/test-data';

const active = /\bactive\b/;

// MG plus a description that matches nothing
async function applyFilters(studyList: StudyListPage): Promise<void> {
  await studyList.clickModality(FILTERS.modality);
  await studyList.filterByDescription(FILTERS.noMatch);
}

test.describe('REQ 04: Visible and clearable filters', { tag: ['@REQ-04', '@severity-medium'] }, () => {
  test('AC1: a filter that matches nothing shows "Nothing found"', async ({ studyList }) => {
    await applyFilters(studyList);

    await expect(studyList.nothingFound).toBeVisible();
    await expect(studyList.rows).toHaveCount(0);
  });

  test('AC2: the MG button and the Description search icon are both marked as active', async ({ studyList }) => {
    await applyFilters(studyList);

    await expect(studyList.modalityButton(FILTERS.modality)).toHaveClass(active);
    await expect(studyList.searchIcon('description')).toHaveClass(active);
  });

  test('AC3: clicking All and emptying the Description filter brings back the original list', async ({ studyList }) => {
    // There is no single control that clears every filter: "All" resets only the modality.
    const original = (await studyList.readRows()).map((r) => r.uid).sort();
    await applyFilters(studyList);

    await studyList.clickModality('All');
    await studyList.filterByDescription('');

    expect((await studyList.readRows()).map((r) => r.uid).sort()).toEqual(original);
  });
});
