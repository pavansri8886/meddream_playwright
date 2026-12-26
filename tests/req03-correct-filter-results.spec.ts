import { expect, test } from '../src/fixtures';
import type { StudyRow } from '../src/pages/study-list.page';
import { FILTERS } from '../src/test-data';

const hasModality = (row: StudyRow, modality: string) => row.modality.split(/,\s*/).includes(modality);
const uids = (rows: StudyRow[]) => rows.map((r) => r.uid).sort();
const summary = (rows: StudyRow[]) => rows.map((r) => `${r.patientId} | ${r.modality} | ${r.description} | ${r.dateTime}`);

test.describe('REQ 03: Correct filter results', { tag: ['@REQ-03', '@severity-high'] }, () => {
  test('AC1: after clicking MG, every row shown includes MG in its modality', async ({ studyList }) => {
    await studyList.clickModality(FILTERS.modality);
    const shown = await studyList.readRows();

    expect(shown.length).toBeGreaterThan(0);
    expect(summary(shown.filter((r) => !hasModality(r, FILTERS.modality))), 'rows without MG').toEqual([]);
  });

  test('AC2: clicking MG shows the same number of studies as counted in the full list', async ({ studyList }) => {
    const expected = (await studyList.readRows()).filter((r) => hasModality(r, FILTERS.modality));
    await studyList.clickModality(FILTERS.modality);
    const shown = await studyList.readRows();

    expect(shown).toHaveLength(expected.length);
    expect(uids(shown)).toEqual(uids(expected));
  });

  test('AC3: after filtering Description by "Histopathology", every row shown contains it', async ({ studyList }) => {
    await studyList.filterByDescription(FILTERS.description);
    const shown = await studyList.readRows();

    expect(shown.length).toBeGreaterThan(0);
    expect(summary(shown.filter((r) => !r.description.includes(FILTERS.description))), 'rows without it').toEqual([]);
  });

  test('AC4: filtering Description by "Histopathology" shows the same number of studies as counted in the full list', async ({ studyList }) => {
    const expected = (await studyList.readRows()).filter((r) => r.description.includes(FILTERS.description));
    await studyList.filterByDescription(FILTERS.description);
    const shown = await studyList.readRows();

    expect(shown).toHaveLength(expected.length);
    expect(uids(shown)).toEqual(uids(expected));
  });

  test('AC5: filtering Description by "mammogram" shows every study whose description contains it, in upper or lower case', async ({ studyList }) => {
    test.fail(true, 'Documented finding: the Description filter only matches the same capitals');
    const expected = (await studyList.readRows()).filter((r) => r.description.toLowerCase().includes(FILTERS.lowerCaseDescription));
    expect(expected.length, 'studies with "mammogram" in any capitals in the full list').toBeGreaterThan(0);
    await studyList.filterByDescription(FILTERS.lowerCaseDescription);
    const shown = await studyList.readRows();

    expect(summary(shown)).toEqual(summary(expected));
  });
});
