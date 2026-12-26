# 🩺 MedDream Viewer: Requirements

![Requirements](https://img.shields.io/badge/requirements-8-blue)
![Acceptance criteria](https://img.shields.io/badge/acceptance_criteria-25-blue)
![High severity](https://img.shields.io/badge/high_severity-6-red)
![Medium severity](https://img.shields.io/badge/medium_severity-2-orange)

| Project | Independent portfolio project, not connected to MedDream |
|---|---|
| **App under test** | https://aws.meddream.com (public demo) |
| **Explored on** | 26 December 2026 |
| **Checked with** | Chromium (Playwright), 1600 × 1000 window, GPU rendering |
| **Author** | Pavan Kumar Naganaboina |

> [!NOTE]
> MedDream's own requirements are not public. These are my assumptions, based on using the public demo and reading the public user guide. A failed test means the app does not meet **my** requirement. It does not prove a defect in the product.

## How it works

```mermaid
flowchart LR
    A[Requirement] --> B[Risk] --> C[Acceptance criteria] --> D[Playwright test] --> E[Result]
```

| Standard | How this project follows its ideas |
|---|---|
| **IEC 62304** | Every requirement will be linked to a test and its result in a traceability table |
| **ISO 14971** | Every requirement names the possible harm and its severity, and the most severe are tested first. Probability is not rated, because it cannot be estimated from a public demo |

## Severity scale

| Severity | Meaning |
|---|---|
| 🔴 High | Could lead to a wrong or missed diagnosis |
| 🟠 Medium | Could delay care or cause confusion, but the user is likely to notice |
| 🟢 Low | Inconvenient, with no effect on the patient |

## How results are checked

The viewer draws everything on the image onto canvases: patient details, zoom, AI findings, scores and markings. None of this is page text that Playwright can read directly, so every AC names how its result is checked.

| Check | How |
|---|---|
| Page text | Text read from the page, such as the study list, the study bar or a message |
| Element state | The state of a page element, such as a button marked as active |
| OCR | Text read from the canvas the viewer draws it on: patient details and zoom from one layer, AI results from another |
| Pixels | Measured in the drawn pixels: the red circle, its position, and the tissue under it |

A layer only counts as shown when it is visible on screen. OCR often mixes up `i`, `l` and `1`, and `o` and `0`, and can add or drop spaces, so before comparing text both sides are lower-cased, spaces are removed and those characters are treated as the same. Apart from that, the text must match. Each viewer test adds screenshots to the test report as evidence.

> [!NOTE]
> MG means mammogram. LCC and RCC are the top-down (craniocaudal) images of the left and right breast. The viewer shows RCC on the **left** half of the screen and LCC on the **right**, as is usual for mammograms, so the ACs name the image, never the side of the screen.

## Summary

| ID | Requirement | Severity | ACs |
|---|---|---|:---:|
| [REQ 01](#req-01-correct-patient) | The viewer shows the same patient as the selected study | 🔴 High | 2 |
| [REQ 02](#req-02-two-patients-open-together) | Two open patients are clearly kept apart | 🔴 High | 4 |
| [REQ 03](#req-03-correct-filter-results) | Filters show every matching study and nothing else | 🔴 High | 5 |
| [REQ 04](#req-04-visible-and-clearable-filters) | Active filters are visible and can be cleared | 🟠 Medium | 3 |
| [REQ 05](#req-05-ai-finding-on-the-correct-breast) | The AI finding appears on the correct breast | 🔴 High | 3 |
| [REQ 06](#req-06-zoom-keeps-the-ai-results-correct) | Zoom does not change the AI results | 🔴 High | 3 |
| [REQ 07](#req-07-hidden-ai-markings-are-obvious) | The user can clearly see when AI markings are hidden | 🔴 High | 3 |
| [REQ 08](#req-08-clear-problem-messages) | Display problems are clearly reported | 🟠 Medium | 2 |

---

## REQ 01: Correct patient

> When the user opens a study, the viewer must show the same patient ID, patient name and study date as the selected row.

| Severity | 🔴 High |
|---|---|
| **Risk** | The doctor reads another patient's scan and gives the wrong treatment |
| **Seen in the demo** | The viewer opens in a new browser tab. The ID, name, date and time are shown on each image. The study bar shows only the date. Many sample patients share the ID "0", so the ID alone is not enough to identify a study |
| **Test data** | Patient ID `iCAD_Test_GSPS_slsth0000069`, study dated 2018-08-20 08:13:39 |

| AC | Given | When | Then | Check |
|---|---|---|---|---|
| **1** | The study list is open | I open a study | The viewer shows the same patient ID and name as the selected row | OCR |
| **2** | The study list is open | I open a study | The viewer shows the same study date and time as the selected row | OCR |

[⬆ Back to summary](#summary)

---

## REQ 02: Two patients open together

> When studies from two patients are open, every image must show which patient it belongs to, and the user must be able to tell the two studies apart.

| Severity | 🔴 High |
|---|---|
| **Risk** | The doctor believes they are looking at the second patient while the first is still on screen |
| **Seen in the demo** | Opening a second study adds it to the same viewer. The images on screen still belong to the first patient. The studies are marked 1 and 2, and the second has a different colour. The study bar shows each study's number, date, modality and description, but not the patient's name or ID. The second study's patient icon has a small warning dot, and only clicking it shows "001" and "Anonym" |
| **Test data** | The study from REQ 01, then the study with patient ID `001`, description `MAMMOGRAM`, dated 2001-01-09 10:59:33. Five studies have the ID `001` and two are dated 2001-01-09, so all three values are needed to find it |

| AC | Given | When | Then | Check |
|---|---|---|---|---|
| **1** | One patient's study is open | I open a second patient's study | Every image still shows the ID, name and date of the patient it belongs to | OCR |
| **2** | Both studies are open | I look at the study bar | Each study has its own number and date | Page text |
| **3** | Both studies are open | I display an image from the second study | It shows the second patient's details | OCR |
| **4** | Both studies are open | I look at the study bar | Each study shows its patient's name or ID | Page text |

> [!IMPORTANT]
> AC 4 is expected to fail, because the study bar shows no patient name or ID: they appear only after clicking the small patient icon. The number and date do not show whose study it is. It is kept as a documented patient safety finding.

[⬆ Back to summary](#summary)

---

## REQ 03: Correct filter results

> A filter must show every study that matches and no study that does not match.

| Severity | 🔴 High |
|---|---|
| **Risk** | A matching study is missing, so the doctor believes the scan was never done |
| **Seen in the demo** | The MG (mammogram) button gave 4 of 49 studies. Some of them have more than one modality, such as `PR, MG, SR`. The Description filter finds part of a description, but only with the same capitals: `mammogram` finds nothing, `Mammogram` finds 1 study and `MAMMOGRAM` finds 2 others |
| **Test data** | Modality button `MG`, and Description filters `Histopathology` and `mammogram` |

| AC | Given | When | Then | Check |
|---|---|---|---|---|
| **1** | The full study list | I click MG | Every row shown includes MG in its modality | Page text |
| **2** | I counted the MG studies in the full list | I click MG | The same number of studies is shown | Page text |
| **3** | The full study list | I filter Description by "Histopathology" | Every row shown contains "Histopathology" in its description | Page text |
| **4** | I counted the studies whose description contains "Histopathology" | I filter Description by "Histopathology" | The same number of studies is shown | Page text |
| **5** | The full study list | I filter Description by "mammogram" | Every study whose description contains "mammogram", in upper or lower case, is shown | Page text |

> [!IMPORTANT]
> AC 5 is expected to fail, because the filter only matches the same capitals. DICOM archives often search this way by design, so this records a risk to the user, not proof of a defect.

[⬆ Back to summary](#summary)

---

## REQ 04: Visible and clearable filters

> The user must be able to see which filters are active. Clearing all filters must bring back the full list. If nothing matches, the app must say so.

| Severity | 🟠 Medium |
|---|---|
| **Risk** | A forgotten filter hides studies and delays care |
| **Seen in the demo** | A filter with no match shows "Nothing found". The "All" button clears only the modality and leaves the text filter active, and there is no single control that clears every filter. The active MG button and the red search icon of the active text filter are both marked `active` in the page |
| **Test data** | Modality `MG` together with Description `zzzz` |

| AC | Given | When | Then | Check |
|---|---|---|---|---|
| **1** | The study list | I use a filter that matches nothing | "Nothing found" is shown | Page text |
| **2** | A modality and a text filter are active | I look at the page | The MG button and the Description search icon are both marked as active | Element state |
| **3** | A modality and a text filter are active | I click All and empty the Description filter | The original list comes back | Page text |

[⬆ Back to summary](#summary)

---

## REQ 05: AI finding on the correct breast

> The number of AI findings, the marking and the score must appear on the image they belong to.

| Severity | 🔴 High |
|---|---|
| **Risk** | The finding is shown on the wrong breast, so the wrong side is examined or treated |
| **Seen in the demo** | The left breast image (BTO LCC) shows "Findings = 1", a red circle and the value 82. The right breast image (BTO RCC) shows "Findings = 0" and no circle. "Case Score = 82" appears on both, because it describes the whole case. RCC is shown on the left half of the screen and LCC on the right |
| **Test data** | The study from REQ 01 |

| AC | Given | When | Then | Check |
|---|---|---|---|---|
| **1** | The AI mammogram is open | I check the LCC image | It shows "Findings = 1", one red circle and the value 82 | OCR and pixels |
| **2** | The AI mammogram is open | I check the RCC image | It shows "Findings = 0" and no circle | OCR and pixels |
| **3** | The AI mammogram is open | I check both images | Both show "Case Score = 82" | OCR |

[⬆ Back to summary](#summary)

---

## REQ 06: Zoom keeps the AI results correct

> Changing the zoom must not change the number of findings or the score. The marking must stay on the same part of the breast.

| Severity | 🔴 High |
|---|---|
| **Risk** | The marking moves away from the suspicious area and the doctor checks the wrong place |
| **Seen in the demo** | The starting zoom fits the image to the window, so it depends on the window size: 0.33 when explored, 0.32 in a 1600 × 1000 window. Changing the zoom to 0.60 kept "Findings = 1" and "Case Score = 82". The marked area moved to the bottom edge of the screen, so the red circle was no longer fully visible. In a 1600 × 1000 window the circle moved off the screen, leaving only its "82" label at the edge, and the two AI lines were pushed into the top corner and drawn over each other, so "Findings = 1" could not be read until the image was panned. Panning one image also pans the other |
| **Test data** | The study from REQ 01, LCC image, zoom 0.60. The starting zoom is read from the image, not assumed |

| AC | Given | When | Then | Check |
|---|---|---|---|---|
| **1** | The AI results are visible | I change the zoom to 0.60 | The findings and the score stay the same | OCR |
| **2** | The AI results are visible | I change the zoom to 0.60 | The circle stays over the same area of the breast | Pixels |
| **3** | I changed the zoom | I return to the starting zoom | The circle is in its original position | Pixels |

[⬆ Back to summary](#summary)

---

## REQ 07: Hidden AI markings are obvious

> When AI markings are hidden, the viewer must clearly tell the user that they are hidden. Showing them again must bring back the same results.

| Severity | 🔴 High |
|---|---|
| **Risk** | The doctor sees no marking, believes the AI found nothing, and misses a possible cancer |
| **Seen in the demo** | The "Show/Hide Measurements" button removes the circle, the number of findings and the score from that image. The only change I noticed is the colour of the small button icon |
| **Test data** | The study from REQ 01, LCC image |

| AC | Given | When | Then | Check |
|---|---|---|---|---|
| **1** | The AI markings are visible | I hide them | Text on or next to the image says the AI markings are hidden, for example "AI markings hidden" | OCR or page text |
| **2** | The AI markings are hidden | I show them again | The same circle, findings and score return | OCR and pixels |
| **3** | I hide the markings on the LCC image | I check the RCC image | It still shows "Findings = 0" and "Case Score = 82" | OCR |

> [!IMPORTANT]
> AC 1 is expected to fail, because no such text was seen in the demo. It is kept as a documented patient safety finding.

[⬆ Back to summary](#summary)

---

## REQ 08: Clear problem messages

> If the browser cannot display or process an image correctly, the viewer must show a clear message that the user can still find later.

| Severity | 🟠 Medium |
|---|---|
| **Risk** | The user does not know the image may be incomplete and relies on it |
| **Seen in the demo** | In a browser without WebGL2 support, the message "Unable to initialize shared WebGL2 context. Your browser or machine may not support it." appeared and closed by itself after a few seconds. The bell icon still showed 1 notification |
| **Test data** | A browser with WebGL turned off, run as a separate browser setup in the Playwright config |

| AC | Given | When | Then | Check |
|---|---|---|---|---|
| **1** | WebGL is turned off | I open a study | A message tells the user that the image may not display correctly | Page text |
| **2** | The message has closed | I open the notifications | I can still read it | Page text |

> [!IMPORTANT]
> AC 1 is expected to fail. The message seen in the demo names the technical cause but does not tell the user that the image may be incomplete.

[⬆ Back to summary](#summary)

---

## Limits of this project

* The tests check that AI results are **displayed** correctly. They do not check whether the AI result is medically correct.
* The demo data belongs to MedDream and can change, so tests should not depend on a fixed total such as 49 studies.
* No real patient data is used or uploaded.
* The viewer needs WebGL2. With a GPU a mammogram loads in 10 to 20 seconds. Loading with software rendering, as on the GitHub Actions runner, has not been timed reliably, so viewer tests there may need longer.
* Two viewers loading at the same time stall each other, and the shared demo is sometimes slow for minutes. Viewer tests therefore run one at a time, wait up to 150 seconds for the images, and are retried once. A retried test is reported as flaky.
* Firefox and WebKit were not checked and may behave differently.
