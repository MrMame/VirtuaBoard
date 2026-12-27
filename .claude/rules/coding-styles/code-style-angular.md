---
paths:
  - "frontend/src/**/*.{ts,html,scss}"
---

- Neue Komponenten/Services/Module nur per Angular CLI (`ng g c|s|m …`).
- State als private `signal()`, öffentlich nur `.asReadonly()`;
- Nur `inject()`, keine Konstruktor-Injection; `effect`/`computed` statt Lifecycle-Hooks.
- Kein `any`; jede Datei ≤ 150 Zeilen.
- Jede neue Logik hat Vitest-Tests (`vi.fn()`, nicht `jasmine`).
