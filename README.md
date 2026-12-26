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

* 📋 [Requirements, risks and acceptance criteria](docs/requirements.md)

## Progress

- [x] Requirements and risks
- [x] Acceptance criteria
- [ ] Playwright tests
- [ ] Traceability table
- [ ] Pipeline with test report

## Author

Pavan Kumar Naganaboina
