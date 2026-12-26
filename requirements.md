# 🩺 MedDream Viewer: Requirements

![Requirements](https://img.shields.io/badge/requirements-8-blue)
![Acceptance criteria](https://img.shields.io/badge/acceptance_criteria-21-blue)
![High risk](https://img.shields.io/badge/high_risk-6-red)
![Medium risk](https://img.shields.io/badge/medium_risk-2-orange)

| Project | Independent portfolio project, not connected to MedDream |
|---|---|
| **App under test** | https://aws.meddream.com (public demo) |
| **Explored on** | 26 December 2026 |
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
| **IEC 62304** | Every requirement is linked to a test and a result |
| **ISO 14971** | Every requirement names the possible harm, and the highest risks are tested first |

## Severity scale

| Severity | Meaning |
|---|---|
| 🔴 High | Could lead to a wrong or missed diagnosis |
| 🟠 Medium | Could delay care or cause confusion, but the user is likely to notice |
| 🟢 Low | Inconvenient, with no effect on the patient |

## Summary

| ID | Requirement | Severity | ACs |
|---|---|---|:---:|
| [REQ 01](#req-01-correct-patient) | The viewer shows the same patient as the selected study | 🔴 High | 2 |
| [REQ 02](#req-02-two-patients-open-together) | Two open patients are clearly kept apart | 🔴 High | 3 |
| [REQ 03](#req-03-correct-filter-results) | Filters show every matching study and nothing else | 🔴 High | 3 |
| [REQ 04](#req-04-visible-and-clearable-filters) | Active filters are visible and can be cleared | 🟠 Medium | 3 |
| [REQ 05](#req-05-ai-finding-on-the-correct-breast) | The AI finding appears on the correct breast | 🔴 High | 3 |
| [REQ 06](#req-06-zoom-keeps-the-ai-results-correct) | Zoom does not change the AI results | 🔴 High | 2 |
| [REQ 07](#req-07-hidden-ai-markings-are-obvious) | The user can clearly see when AI markings are hidden | 🔴 High | 3 |
| [REQ 08](#req-08-clear-problem-messages) | Display problems are clearly reported | 🟠 Medium | 2 |

---

## REQ 01: Correct patient

> When the user opens a study, the viewer must show the same patient ID, patient name and study date as the selected row.

| Severity | 🔴 High |
|---|---|
| **Risk** | The doctor reads another patient's scan and gives the wrong treatment |
| **Seen in the demo** | The viewer opens in a new browser tab. The ID, name and date are shown on each image. Many sample patients share the ID "0", so the ID alone is not enough to identify a study |
| **Test data** | Study with ID `iCAD_Test_GSPS_slsth0000069`, dated 2018-08-20 08:13:39 |

| AC | Given | When | Then |
|---|---|---|---|
| **1** | The study list is open | I open a study | The viewer shows the same patient ID and name as the selected row |
| **2** | The study list is open | I open a study | The viewer shows the same study date and time as the selected row |

[⬆ Back to summary](#summary)

---

## REQ 02: Two patients open together

> When studies from two patients are open, every image must show which patient it belongs to, and the user must be able to tell the two studies apart.

| Severity | 🔴 High |
|---|---|
| **Risk** | The doctor believes they are looking at the second patient while the first is still on screen |
| **Seen in the demo** | Opening a second study adds it to the same viewer. The images on screen still belong to the first patient. The studies are marked 1 and 2, and the second has a different colour |
| **Test data** | The study from REQ 01, then the study with ID `001`, description `MAMMOGRAM`, dated 2001-01-09 |

| AC | Given | When | Then |
|---|---|---|---|
| **1** | One patient's study is open | I open a second patient's study | Every image still shows the ID, name and date of the patient it belongs to |
| **2** | Both studies are open | I look at the study bar | Each study has its own number and date |
| **3** | Both studies are open | I display an image from the second study | It shows the second patient's details |

[⬆ Back to summary](#summary)

---

## REQ 03: Correct filter results

> A filter must show every study that matches and no study that does not match.

| Severity | 🔴 High |
|---|---|
| **Risk** | A matching study is missing, so the doctor believes the scan was never done |
| **Seen in the demo** | The MG (mammogram) button gave 4 of 49 studies. Some of them have more than one modality, such as `PR, MG, SR` |
| **Test data** | Modality button `MG`, and Description filter `Histopathology` |

| AC | Given | When | Then |
|---|---|---|---|
| **1** | The full study list | I click MG | Every row shown includes MG in its modality |
| **2** | I counted the MG studies in the full list | I click MG | The same number of studies is shown |
| **3** | The full study list | I filter Description by "Histopathology" | Every row shown has that description |

[⬆ Back to summary](#summary)

---

## REQ 04: Visible and clearable filters

> The user must be able to see which filters are active. Clearing all filters must bring back the full list. If nothing matches, the app must say so.

| Severity | 🟠 Medium |
|---|---|
| **Risk** | A forgotten filter hides studies and delays care |
| **Seen in the demo** | A filter with no match shows "Nothing found". The "All" button clears only the modality and leaves the text filter active. The active text filter has a red search icon |
| **Test data** | Modality `MG` together with Description `zzzz` |

| AC | Given | When | Then |
|---|---|---|---|
| **1** | The study list | I use a filter that matches nothing | "Nothing found" is shown |
| **2** | A modality and a text filter are active | I look at the page | Both are visibly marked as active |
| **3** | Filters are active | I clear all of them | The original list comes back |

[⬆ Back to summary](#summary)

---

## REQ 05: AI finding on the correct breast

> The number of AI findings, the marking and the score must appear on the image they belong to.

| Severity | 🔴 High |
|---|---|
| **Risk** | The finding is shown on the wrong breast, so the wrong side is examined or treated |
| **Seen in the demo** | The left breast image (BTO LCC) shows "Findings = 1", a red circle and the value 82. The right breast image (BTO RCC) shows "Findings = 0" and no circle. "Case Score = 82" appears on both, because it describes the whole case |
| **Test data** | The study from REQ 01 |

| AC | Given | When | Then |
|---|---|---|---|
| **1** | The AI mammogram is open | I check the left breast image | It shows "Findings = 1", one red circle and the value 82 |
| **2** | The AI mammogram is open | I check the right breast image | It shows "Findings = 0" and no circle |
| **3** | The AI mammogram is open | I check both images | Both show "Case Score = 82" |

[⬆ Back to summary](#summary)

---

## REQ 06: Zoom keeps the AI results correct

> Changing the zoom must not change the number of findings or the score. The marking must stay on the same part of the breast.

| Severity | 🔴 High |
|---|---|
| **Risk** | The marking moves away from the suspicious area and the doctor checks the wrong place |
| **Seen in the demo** | Changing the zoom from 0.33 to 0.60 kept "Findings = 1" and "Case Score = 82". The marked area moved to the bottom edge of the screen, so the red circle was no longer fully visible |
| **Test data** | The study from REQ 01, left breast image, zoom 0.60 |

| AC | Given | When | Then |
|---|---|---|---|
| **1** | The AI results are visible | I change the zoom to 0.60 | The findings and the score stay the same |
| **2** | I changed the zoom | I return to the original zoom | The circle is in its original position |

[⬆ Back to summary](#summary)

---

## REQ 07: Hidden AI markings are obvious

> When AI markings are hidden, the viewer must clearly tell the user that they are hidden. Showing them again must bring back the same results.

| Severity | 🔴 High |
|---|---|
| **Risk** | The doctor sees no marking, believes the AI found nothing, and misses a possible cancer |
| **Seen in the demo** | The "Show/Hide Measurements" button removes the circle, the number of findings and the score from that image. The only change I noticed is the colour of the small button icon |
| **Test data** | The study from REQ 01, left breast image |

| AC | Given | When | Then |
|---|---|---|---|
| **1** | The AI markings are visible | I hide them | The image shows a clear text such as "AI markings hidden" |
| **2** | The AI markings are hidden | I show them again | The same circle, findings and score return |
| **3** | I hide the markings on the left image | I check the right image | Its AI results are still visible |

> [!IMPORTANT]
> AC 1 is expected to fail, because no such text was seen in the demo. It is kept as a documented patient safety finding.

[⬆ Back to summary](#summary)

---

## REQ 08: Clear problem messages

> If the browser cannot display or process an image correctly, the viewer must show a clear message that the user can still find later.

| Severity | 🟠 Medium |
|---|---|
| **Risk** | The user does not know the image may be incomplete and relies on it |
| **Seen in the demo** | In a browser without WebGL2 support, the message "Unable to initialize shared WebGL2 context" appeared and closed by itself after a few seconds. The bell icon still showed 1 notification |
| **Test data** | A browser with WebGL turned off |

| AC | Given | When | Then |
|---|---|---|---|
| **1** | WebGL is turned off | I open a study | A message explains the problem |
| **2** | The message has closed | I open the notifications | I can still read it |

[⬆ Back to summary](#summary)

---

## Limits of this project

* The tests check that AI results are **displayed** correctly. They do not check whether the AI result is medically correct.
* The demo data belongs to MedDream and can change, so tests should not depend on a fixed total such as 49 studies.
* No real patient data is used or uploaded.
