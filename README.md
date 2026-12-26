# 🩺 MedDream Viewer: Playwright Tests

![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2EAD33)
![Requirements](https://img.shields.io/badge/requirements-8-blue)
![Status](https://img.shields.io/badge/status-in_progress-orange)

End to end tests for a medical scan viewer, focused on one question: **could this problem harm a patient?**

The project covers patient identity, study filters and how AI breast cancer findings are displayed.

> [!NOTE]
> Independent portfolio project, not connected to MedDream. It uses only the public demo and its sample data.

## Approach

```mermaid
flowchart LR
    A[Requirement] --> B[Risk] --> C[Acceptance criteria] --> D[Playwright test] --> E[Result]
```

The process follows the ideas of **IEC 62304** (software lifecycle) and **ISO 14971** (risk management).

## Documents

* 📋 [Requirements, risks and acceptance criteria](requirements.md)

## Running the tests

You need Node.js 18 or later, and a GPU: the viewer draws images with WebGL2.

```bash
npm ci
npx playwright install chromium
npm test              # everything
npm run test:list     # study list tests only, under a minute
npm run report        # HTML report, with screenshots as evidence
```

| Project | Requirements | Notes |
|---|---|---|
| `study-list` | REQ 03, 04 | Runs in parallel |
| `viewer` | REQ 01, 02, 05, 06, 07 | One test at a time, because two viewers loading together stall each other |
| `viewer-webgl-off` | REQ 08 | WebGL turned off, so images cannot be displayed |

Acceptance criteria that document a finding are marked with `test.fail()`. They pass while the finding is still present, and Playwright reports them as failed if the app changes and they start to pass.

## How the viewer is checked

The viewer draws patient details, AI results and markings on canvases, not as page text. The tests read those canvases directly: OCR with Tesseract for text, pixel analysis for the red circle, and a tissue comparison to check that the circle stays on the same spot when zooming. See [How results are checked](requirements.md#how-results-are-checked).

## Project structure

| Path | Contents |
|---|---|
| `tests/` | One spec per requirement, one test per acceptance criterion |
| `src/pages/` | Page objects: study list, viewer, viewport |
| `src/support/` | OCR, canvas reading, text matching |
| `src/test-data.ts` | The demo studies used, found by Study Instance UID |

## Progress

- [x] Requirements and risks
- [x] Acceptance criteria
- [x] Playwright tests
- [ ] Traceability table
- [ ] Pipeline with test report

## Author

Pavan Kumar Naganaboina
