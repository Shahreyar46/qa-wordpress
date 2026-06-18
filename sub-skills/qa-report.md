# QA Report — Local and CI Report Viewer

Generates and opens HTML test reports for all test layers.

---

## Local Report Commands

### Run all tests + generate combined report
```bash
npm run test:report
```
Opens `test-results/report.html` — combined PHPUnit + Jest + Playwright results.

### Jest coverage report
```bash
npm run test:jest
npm run open:coverage
```
Opens `coverage/index.html` — branch/function/line coverage per file.

### Playwright E2E report
```bash
npm run test:e2e
npm run open:e2e-report
```
Opens `playwright-report/index.html` — pass/fail per spec, screenshots on failure, traces.

### PHPUnit coverage report
```bash
./vendor/bin/phpunit --testsuite Unit --coverage-html coverage-report/
npm run open:php-coverage
```
Opens `coverage-report/index.html` — line coverage per PHP class.

### Combined report only (after tests already ran)
```bash
npm run report:generate
```
Reads existing `test-results/jest-results.json`, `test-results/phpunit-results.xml`, `test-results/playwright-results.json` and builds `test-results/report.html`.

---

## CI Report Artifacts

GitHub Actions uploads these artifacts on every run:

| Artifact | Contents | Job |
|---|---|---|
| `phpunit-coverage` | PHP line coverage HTML | phpunit |
| `jest-coverage` | JS branch/function/line coverage | jest |
| `playwright-report` | E2E pass/fail + screenshots + traces | e2e |
| `qa-combined-report` | Unified report.html | jest |
| `mutation-report` | Infection HTML mutation results | mutation |

Download from: GitHub → Actions → select run → Artifacts section.

---

## Report Directory Structure

```
archivemaster-qa/
├── coverage/           ← Jest coverage (gitignored)
│   └── index.html
├── coverage-report/    ← PHPUnit coverage (gitignored)
│   └── index.html
├── playwright-report/  ← Playwright HTML report (gitignored)
│   └── index.html
└── test-results/       ← Combined + raw results (gitignored)
    ├── report.html     ← Combined report
    ├── jest-results.json
    ├── phpunit-results.xml
    └── playwright-results.json
```

---

## Viewing CI Reports Locally

1. Go to GitHub → Actions → select run
2. Scroll to Artifacts section
3. Download `qa-combined-report.zip`
4. Extract → open `report.html` in browser

---

## Rules

- Never commit report files — all report dirs are in `.gitignore`
- Combined report requires all 3 test layers to have run first
- PHPUnit coverage requires `xdebug` or `pcov` extension installed locally
