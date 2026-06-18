# QA CI — GitHub Actions Workflow Generator

Generates a production-grade CI/CD workflow for WordPress plugin test suites.

---

## Output File

`.github/workflows/qa.yml`

---

## Template

```yaml
name: QA Test Suite

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]
  schedule:
    - cron: '0 2 * * 1'  # Weekly Monday 2am UTC — mutation tests
  workflow_dispatch:

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:

  # ── Regression smoke (fast gate — every PR) ────────────────
  regression:
    name: Regression Smoke
    runs-on: ubuntu-latest
    timeout-minutes: 10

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
          extensions: mysqli, pdo_mysql, zip
          coverage: none

      - name: Cache Composer
        uses: actions/cache@v4
        with:
          path: vendor
          key: composer-${{ hashFiles('composer.lock') }}

      - name: Install Composer
        run: composer install --no-interaction --prefer-dist

      - name: Install WP test suite
        run: bash bin/install-wp-tests.sh wordpress_test root root 127.0.0.1 latest

      - name: Run regression smoke
        run: ./vendor/bin/phpunit --testsuite Regression --colors=always

  # ── PHPUnit matrix (all PHP versions) ─────────────────────
  phpunit:
    name: PHPUnit PHP ${{ matrix.php }}
    runs-on: ubuntu-latest
    needs: regression
    timeout-minutes: 20

    strategy:
      fail-fast: false
      matrix:
        php: ["7.4", "8.0", "8.1", "8.2"]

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

      - name: Setup PHP ${{ matrix.php }}
        uses: shivammathur/setup-php@v2
        with:
          php-version: ${{ matrix.php }}
          extensions: mysqli, pdo_mysql, zip
          coverage: ${{ matrix.php == '8.1' && 'xdebug' || 'none' }}

      - name: Cache Composer
        uses: actions/cache@v4
        with:
          path: vendor
          key: composer-${{ matrix.php }}-${{ hashFiles('composer.lock') }}

      - name: Install Composer
        run: composer install --no-interaction --prefer-dist

      - name: Install WP test suite
        run: bash bin/install-wp-tests.sh wordpress_test root root 127.0.0.1 latest

      - name: Run Unit tests
        run: ./vendor/bin/phpunit --testsuite Unit --colors=always

      - name: Run Integration + API tests
        run: ./vendor/bin/phpunit --testsuite Integration,API --colors=always

      - name: Generate coverage report (PHP 8.1 only)
        if: matrix.php == '8.1'
        run: |
          ./vendor/bin/phpunit --testsuite Unit \
            --coverage-clover coverage.xml \
            --coverage-html coverage-report/ \
            --coverage-xml coverage/coverage-xml \
            --log-junit coverage/phpunit.junit.xml

      - name: Upload PHPUnit coverage
        if: matrix.php == '8.1'
        uses: actions/upload-artifact@v4
        with:
          name: phpunit-coverage
          path: coverage-report/
          retention-days: 30

  # ── Jest JS tests ──────────────────────────────────────────
  jest:
    name: Jest
    runs-on: ubuntu-latest
    needs: regression
    timeout-minutes: 10

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version-file: ".nvmrc"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Run Jest with coverage
        run: npx jest --coverage --colors

      - name: Upload Jest coverage
        uses: actions/upload-artifact@v4
        with:
          name: jest-coverage
          path: coverage/
          retention-days: 30

  # ── Playwright E2E (push to main/develop only) ─────────────
  e2e:
    name: Playwright E2E
    runs-on: ubuntu-latest
    needs: [phpunit, jest]
    if: github.event_name == 'push'
    timeout-minutes: 30

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version-file: ".nvmrc"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium

      - name: Run Playwright tests
        run: npx playwright test tests/e2e/specs/ --reporter=html
        env:
          WP_BASE_URL: ${{ secrets.WP_STAGING_URL }}
          WP_ADMIN_USER: ${{ secrets.WP_ADMIN_USER }}
          WP_ADMIN_PASS: ${{ secrets.WP_ADMIN_PASS }}
          CI: true

      - name: Upload Playwright report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30

      - name: Upload Playwright traces (on failure)
        uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-traces
          path: test-results/
          retention-days: 7

  # ── Visual regression (push only) ─────────────────────────
  visual:
    name: Visual Regression
    runs-on: ubuntu-latest
    needs: e2e
    if: github.event_name == 'push'
    timeout-minutes: 20

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version-file: ".nvmrc"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium

      - name: Run visual regression tests
        run: npx playwright test tests/e2e/visual/ --reporter=html
        env:
          WP_BASE_URL: ${{ secrets.WP_STAGING_URL }}
          WP_ADMIN_USER: ${{ secrets.WP_ADMIN_USER }}
          WP_ADMIN_PASS: ${{ secrets.WP_ADMIN_PASS }}
          CI: true

      - name: Upload visual diff report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: visual-regression-report
          path: playwright-report/
          retention-days: 30

      - name: Upload snapshot diffs (on failure)
        uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: visual-diffs
          path: test-results/
          retention-days: 14

  # ── Accessibility (push only) ──────────────────────────────
  accessibility:
    name: Accessibility (WCAG 2.1 AA)
    runs-on: ubuntu-latest
    needs: [phpunit, jest]
    if: github.event_name == 'push'
    timeout-minutes: 20

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version-file: ".nvmrc"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium

      - name: Run accessibility tests
        run: npx playwright test tests/e2e/accessibility/ --reporter=html
        env:
          WP_BASE_URL: ${{ secrets.WP_STAGING_URL }}
          WP_ADMIN_USER: ${{ secrets.WP_ADMIN_USER }}
          WP_ADMIN_PASS: ${{ secrets.WP_ADMIN_PASS }}

      - name: Upload accessibility report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: accessibility-report
          path: playwright-report/
          retention-days: 30

  # ── Lighthouse CI performance (push only) ─────────────────
  performance:
    name: Performance (Lighthouse CI)
    runs-on: ubuntu-latest
    needs: [phpunit, jest]
    if: github.event_name == 'push'
    timeout-minutes: 20

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version-file: ".nvmrc"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Run Lighthouse CI
        run: npx lhci autorun --config=tests/performance/lighthouserc.js
        env:
          WP_BASE_URL: ${{ secrets.WP_STAGING_URL }}
          LHCI_GITHUB_APP_TOKEN: ${{ secrets.LHCI_GITHUB_APP_TOKEN }}

      - name: Upload Lighthouse report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: lighthouse-report
          path: .lighthouseci/
          retention-days: 30

  # ── Mutation testing (weekly + [mutation] commit trigger) ──
  mutation:
    name: Mutation Testing
    runs-on: ubuntu-latest
    needs: phpunit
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

      - name: Cache Composer
        uses: actions/cache@v4
        with:
          path: vendor
          key: composer-mutation-${{ hashFiles('composer.lock') }}

      - name: Install Composer
        run: composer install --no-interaction --prefer-dist

      - name: Install WP test suite
        run: bash bin/install-wp-tests.sh wordpress_test root root 127.0.0.1 latest

      - name: Generate coverage for Infection
        run: |
          ./vendor/bin/phpunit --testsuite Unit \
            --coverage-xml=coverage/coverage-xml \
            --log-junit=coverage/phpunit.junit.xml

      - name: Run Infection mutation tests
        run: |
          ./vendor/bin/infection \
            --threads=4 \
            --coverage=coverage/ \
            --min-msi=65 \
            --min-covered-msi=75 \
            --logger-html="QA Docs/mutation-results/infection.html"

      - name: Upload mutation report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: mutation-report
          path: QA Docs/mutation-results/
          retention-days: 30
```

---

## Required GitHub Secrets

Add these in repo Settings → Secrets → Actions:

| Secret | Description |
|--------|-------------|
| `WP_STAGING_URL` | Staging WordPress URL for E2E/a11y/perf tests |
| `WP_ADMIN_USER` | WordPress admin username |
| `WP_ADMIN_PASS` | WordPress admin password |
| `LHCI_GITHUB_APP_TOKEN` | Lighthouse CI GitHub App token (optional, enables PR status) |

**Never put these values in the workflow file or `.env` committed to repo.**

---

## `.nvmrc` File

Create `{plugin-slug}/.nvmrc`:
```
20
```

GitHub Actions reads this via `node-version-file: ".nvmrc"`.

---

## `.gitignore` Entries to Add

```
.env
node_modules/
playwright-report/
test-results/
html-report/
coverage/
coverage-report/
.lighthouseci/
QA Docs/mutation-results/
```

---

## Job Dependency Graph

```
regression (every PR/push)
    ↓
phpunit matrix ← jest (parallel)
    ↓               ↓
    e2e (push only)
    ↓
    visual (push only)

phpunit + jest → accessibility (push only)
phpunit + jest → performance (push only)
phpunit → mutation (weekly/[mutation] tag only)
```

---

## Rules

- Regression smoke runs on every PR — fastest feedback loop
- PHPUnit runs on PHP matrix (7.4, 8.0, 8.1, 8.2) — catch version compat issues early
- E2E, visual, accessibility, performance run on push only — too slow/stateful for every PR
- Mutation runs weekly + `[mutation]` commit tag — too slow for CI on every push
- `concurrency` group cancels stale runs on same branch — saves CI minutes
- `timeout-minutes` on every job — prevents hung jobs eating quota
- Coverage uploaded as artifact — not as PR comment (avoids flaky comment permissions)
- `retention-days: 30` for reports, `7` for traces — balance storage vs debuggability
- All jobs use `node-version-file: ".nvmrc"` — never hardcode Node version
