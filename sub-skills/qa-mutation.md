# QA Mutation — Infection PHP Mutation Testing

Proves that PHPUnit tests actually catch bugs. Mutation testing is the QA of your QA.

---

## What Mutation Testing Does

Infection PHP automatically modifies your source code (introduces "mutations" — bugs), then runs your test suite. If your tests DON'T catch the bug, that's a "killed" mutation escape — your test coverage is weak.

```
Your code:       if ($status === 'active') { return true; }
Mutation:        if ($status !== 'active') { return true; }  ← flipped operator

If tests pass → mutation ESCAPED → tests don't catch this bug
If tests fail → mutation KILLED → tests are catching bugs ✅
```

**Mutation Score Indicator (MSI):** percentage of mutations killed by tests.
- < 50% MSI = tests are mostly decorative
- 60-75% MSI = decent coverage
- 75-90% MSI = strong coverage (senior QA target)
- > 90% MSI = excellent (diminishing returns above this)

---

## Dependencies

Add to `composer.json`:
```json
{
    "require-dev": {
        "infection/infection": "^0.27"
    }
}
```

---

## Config File

Create `infection.json5` in plugin root:

```json5
{
    "$schema": "vendor/infection/infection/resources/schema.json",
    "source": {
        "directories": ["includes"],
        "excludes": [
            "vendor",
            "tests",
            "node_modules"
        ]
    },
    "logs": {
        "text": "QA Docs/mutation-results/infection.log",
        "html": "QA Docs/mutation-results/infection.html",
        "json": "QA Docs/mutation-results/infection.json",
        "summary": "QA Docs/mutation-results/summary.log",
        "perMutator": "QA Docs/mutation-results/per-mutator.md"
    },
    "mutators": {
        // Core logic mutators — most important
        "@arithmetic": true,          // +→-, *→/, etc.
        "@boolean": true,             // true→false, &&→||
        "@comparison": true,          // ===→!==, >→>=, etc.
        "@conditional_boundary": true, // >→>=, <→<=
        "@conditional_negation": true, // if(x)→if(!x)
        "@logical_connective": true,   // &&→||, ||→&&
        "@null": true,                // null→0, null→''
        "@removal": true,             // remove statements
        "@return_value": true,        // return true→false

        // Disable slow/noisy mutators for first pass
        "@regex": false,              // too slow
        "@sort": false               // rarely meaningful
    },
    "minMsi": 65,
    "minCoveredMsi": 75,
    "phpUnit": {
        "configDir": "."
    },
    "testFramework": "phpunit",
    "testFrameworkOptions": "--testsuite Unit",
    "threads": 4,
    "timeout": 10
}
```

---

## Running Mutation Tests

```bash
# First run — slow, generates full report
./vendor/bin/infection --threads=4 --show-mutations

# Fast run — only changed files (use in dev)
./vendor/bin/infection --threads=4 --git-diff-filter=AM

# With coverage (faster second+ runs)
./vendor/bin/phpunit --coverage-xml=coverage/coverage-xml --log-junit=coverage/phpunit.junit.xml
./vendor/bin/infection --threads=4 --coverage=coverage/
```

---

## Reading Mutation Results

```
Infection Mutation Testing Framework
=====================================
Running initial test suite...
OK (24 tests, 48 assertions)

Processing source code files:
  7 source files found.
  247 mutations generated.

Running mutation tests:
  ✓ 187 mutations killed (75.7%)
  ✗  38 mutations escaped (15.4%)
  ~  14 mutations timed out (5.7%)
  S   8 mutations skipped (3.2%)

Metrics:
  Mutation Score Indicator (MSI): 75%
  Mutation Code Coverage: 89%
  Covered Code MSI: 84%
```

**Escaped mutations = weak tests.** For each escaped mutation, check the test file:
- Is there a test for that specific condition?
- Does the test verify the RESULT, not just that the method ran?

---

## Interpreting Escaped Mutations

Infection generates `infection.log` showing exactly what escaped:

```
Escaped mutants:
================

1. /includes/class-dark-mode-option.php:47    [M] ConditionalNegation
   Original: if ($value === 'enabled') {
   Mutant:   if ($value !== 'enabled') {
   Tests that ran: DarkModeOptionTest::test_get_status

   → Your test calls get_status() but never asserts what it returns
   → Fix: Add $this->assertEquals('enabled', $sut->get_status())
```

For each escaped mutation, write the missing assertion in the corresponding test.

---

## Mutation Test Workflow (TDD-style)

```
1. Run Infection → note escaped mutations
2. For each escape → write test that WOULD catch it
3. Verify new test fails on the mutation (run with --mutator flag)
4. Verify new test passes on real code
5. Re-run Infection → confirm MSI improves
6. Repeat until MSI ≥ 75%
```

---

## CI Integration

Add to `.github/workflows/qa.yml` (runs AFTER phpunit, weekly not every PR — slow):

```yaml
  mutation:
    name: Mutation Testing
    runs-on: ubuntu-latest
    if: github.event_name == 'schedule' || contains(github.event.head_commit.message, '[mutation]')
    timeout-minutes: 60

    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_ROOT_PASSWORD: root
          MYSQL_DATABASE: wordpress_test
        ports: ["3306:3306"]
        options: >-
          --health-cmd="mysqladmin ping"
          --health-interval=10s
          --health-timeout=5s
          --health-retries=5

    steps:
      - uses: actions/checkout@v4

      - name: Setup PHP
        uses: shivammathur/setup-php@v2
        with:
          php-version: "8.1"
          extensions: mysqli, pdo_mysql
          coverage: xdebug

      - name: Install Composer
        run: composer install --no-interaction

      - name: Install WP test suite
        run: bash bin/install-wp-tests.sh wordpress_test root root 127.0.0.1 latest

      - name: Generate coverage for Infection
        run: |
          ./vendor/bin/phpunit --testsuite Unit \
            --coverage-xml=coverage/coverage-xml \
            --log-junit=coverage/phpunit.junit.xml

      - name: Run Infection
        run: |
          ./vendor/bin/infection \
            --threads=4 \
            --coverage=coverage/ \
            --min-msi=65 \
            --min-covered-msi=75 \
            --logger-html=QA\ Docs/mutation-results/infection.html

      - name: Upload mutation report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: mutation-report
          path: QA Docs/mutation-results/
          retention-days: 30

# Weekly schedule:
on:
  schedule:
    - cron: '0 2 * * 1'  # Every Monday at 2am UTC
```

---

## MSI Targets by Layer

| Layer | MSI Target | Why |
|-------|-----------|-----|
| Unit (pure PHP) | ≥ 75% | No external deps — no excuse for low MSI |
| Integration | ≥ 60% | DB operations harder to mutate cleanly |
| API | ≥ 70% | HTTP status + response shape well-testable |

---

## Rules

- Run mutation tests AFTER unit tests pass — mutation tests run your test suite, so suite must be clean first
- Run on `--testsuite Unit` only — integration/API tests too slow for mutation
- `--git-diff-filter=AM` in local dev — only mutate files you changed
- MSI < 65% on new code = do NOT merge — tests don't prove correctness
- Treat escaped mutations as bugs in test code — fix the test, not the threshold
- Don't raise `minMsi` threshold to make it pass — write the missing assertions
