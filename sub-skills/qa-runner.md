# QA Runner — Test Executor + Reporter

Runs all generated test suites, captures output, saves results.

---

## Read Config First

Read `QA Docs/qa-config.json` for paths. Never hardcode.

---

## Run Order

Run in this sequence (parallel where possible):

### 1. PHPUnit Unit Tests
```bash
cd {qa_repo}/{plugin_slug}
./vendor/bin/phpunit --testsuite Unit --colors=always 2>&1
```

### 2. WPUnit Integration + API Tests (sequential — share WP db)
```bash
./vendor/bin/phpunit --testsuite Integration --colors=always 2>&1
./vendor/bin/phpunit --testsuite API --colors=always 2>&1
```

### 3. Jest JS Tests (parallel with PHP — no shared state)
```bash
npx jest --colors 2>&1
```

### 4. Playwright E2E (last — needs real running WP site)
```bash
npx playwright test --reporter=list 2>&1
```

---

## Capture Results

For each suite capture:
- Exit code (0 = pass, non-zero = fail)
- Total tests run
- Passed count
- Failed count
- Failed test names + error messages

Parse PHPUnit XML output if available:
```bash
./vendor/bin/phpunit --log-junit QA\ Docs/test-results/phpunit-{timestamp}.xml
```

---

## Save Results

Write `QA Docs/test-results/{YYYY-MM-DD-HH-mm}.json`:
```json
{
  "timestamp": "2026-05-19T10:00:00Z",
  "plugin": "archive-master",
  "version": "1.12.4",
  "suites": {
    "unit": { "total": 24, "passed": 24, "failed": 0, "failures": [] },
    "integration": { "total": 18, "passed": 17, "failed": 1, "failures": [
      { "test": "test_archive_order_deletes_from_main_db", "error": "assertion failed: expected true, got false" }
    ]},
    "api": { "total": 31, "passed": 31, "failed": 0, "failures": [] },
    "e2e": { "total": 12, "passed": 11, "failed": 1, "failures": [
      { "test": "archive-orders.spec.ts:42", "error": "element not found: [data-testid='archive-btn']" }
    ]},
    "jest": { "total": 9, "passed": 9, "failed": 0, "failures": [] }
  },
  "totals": { "total": 94, "passed": 92, "failed": 2 }
}
```

---

## Print Summary Table

```
╔══════════════════════════════════════════════╗
║      QA RESULTS — archive-master v1.12.4     ║
╠══════════════╦════════╦════════╦═════════════╣
║ Layer        ║ Total  ║ Passed ║ Failed      ║
╠══════════════╬════════╬════════╬═════════════╣
║ Unit         ║ 24     ║ 24     ║ 0  ✅       ║
║ Integration  ║ 18     ║ 17     ║ 1  ❌       ║
║ API          ║ 31     ║ 31     ║ 0  ✅       ║
║ E2E          ║ 12     ║ 11     ║ 1  ❌       ║
║ Jest         ║ 9      ║ 9      ║ 0  ✅       ║
╠══════════════╬════════╬════════╬═════════════╣
║ TOTAL        ║ 94     ║ 92     ║ 2           ║
╚══════════════╩════════╩════════╩═════════════╝

❌ Failed tests:
  Integration: test_archive_order_deletes_from_main_db
    → assertion failed: expected true, got false

  E2E: archive-orders.spec.ts:42
    → element not found: [data-testid="archive-btn"]
```

---

## On Failure

For each failed test:
1. Show full error + stack trace
2. Suggest likely cause:
   - "Element not found" → missing `data-testid` attribute in React component
   - "Table doesn't exist" → WP test DB not installed, run `/qa-wordpress setup`
   - "Class not found" → autoload issue, run `composer dump-autoload`
   - "401 Unauthorized" → nonce or auth issue in test setup
3. Ask: "Fix these failures now? (y/n)"
4. If yes → attempt fix and rerun failing tests only

---

## Generating Reports

After running tests, generate and view reports:

```bash
# Combined report (all layers)
npm run test:report

# Individual reports
npm run open:coverage        # Jest coverage
npm run open:e2e-report      # Playwright HTML report
npm run open:php-coverage    # PHPUnit coverage

# CI: download artifacts from GitHub Actions → select run → Artifacts
```

Read `sub-skills/qa-report.md` for full report documentation.
