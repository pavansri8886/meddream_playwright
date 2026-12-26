// Data from the MedDream public demo, checked on 26 Dec 2026. The demo can change,
// so if lots of tests fail at once, check this first.
// Studies are found by Study Instance UID because some patients share IDs ("0", "001").
// Patient name, ID and date are read from the study list during the test.

// Mammogram with AI results (REQ 01, 02, 05-08)
export const AI_MAMMOGRAM = {
  uid: '1.2.752.24.7.1824500962.6452135',
  ai: {
    caseScore: 82,
    LCC: { findings: 1, markValue: 82 },
    RCC: { findings: 0 },
  },
} as const;

// Second patient for REQ 02 (ID 001, MAMMOGRAM, 2001-01-09)
export const SECOND_PATIENT_MAMMOGRAM = {
  uid: '1.2.840.113619.2.66.2158408118.16050010109105933.20000',
  seriesToShow: 'LCC',
} as const;

// REQ 03 and 04
export const FILTERS = {
  modality: 'MG',
  description: 'Histopathology',
  lowerCaseDescription: 'mammogram',
  noMatch: 'zzzz',
} as const;

// REQ 06
export const ZOOM_TARGET = '0.60';
