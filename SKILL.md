---
name: qa-wordpress
description: Senior QA engineer for ANY WordPress plugin. Auto-discovers features, writes comprehensive PHPUnit unit tests, WPUnit integration tests, REST API tests, Jest component tests (TypeScript, userEvent, coverage gates), Playwright E2E tests (factory pattern, data-testid, waitForResponse), visual regression tests (Playwright snapshots), accessibility tests (axe-core WCAG 2.1 AA), performance tests (Lighthouse CI, Core Web Vitals budgets), regression smoke suite, and mutation tests (Infection PHP). Supports three automation modes: LOCAL (test against local dev site), LIVE (test against remote/staging site like wpdarkmode-e2e pattern), and DOCKER+CI/CD (containerized + GitHub Actions pipeline like flexorder-e2e pattern). Asks user to choose mode before writing any code. All code at senior QA level: AAA structure, security-first, test data factories, no hardcoded credentials, no fragile selectors, no waitForTimeout. Also reviews and improves existing QA codebases. Use whenever: writing tests, running QA, reviewing test quality, adding coverage, setting up automation, fixing flaky tests, auditing a test suite, setting up Docker-based CI, integrating with GitHub Actions.
---

# QA WordPress — Senior QA Engineer Orchestrator

Full test automation for ANY WordPress plugin. Writes tests like a senior QA engineer — not just "does it work" but coverage of edge cases, auth/permissions, validation errors, data integrity, and regression guardrails.

Also reviews and improves existing QA codebases. When pointed at a test repo, identifies and fixes: fragile selectors, hardcoded credentials, mixed module systems, missing test layers, bad naming, race conditions, and CI/CD gaps.

---

## Step 0 — Mode Selection (ALWAYS run first)

Before writing ANY config or test code, ask the user:

```
Which automation mode do you want?

  1. LOCAL  — Tests run against your local dev site (LocalWP, XAMPP, Valet, etc.)
              Best for: active development, fast iteration, no internet needed
              Needs: local WP server running, site URL, admin credentials, browser choice

  2. LIVE   — Tests run against a remote/staging site (like wpdarkmode-e2e-automation)
              Best for: regression testing against deployed environments
              Needs: staging site URL + credentials, CI/CD triggers on push
              Generates: GitHub Actions workflow, email/Slack notifications on failure

  3. DOCKER + CI/CD — Containerized tests, spins up fresh WP + DB per run
              Best for: isolated, reproducible CI, no shared state
              Needs: Docker + Docker Compose, GitHub Actions
              Generates: Dockerfile, docker-compose.yml, full CI pipeline

Which mode? (1/2/3 or local/live/docker)
```

After user chooses, ask the mode-specific follow-up questions (see Mode Config below), then proceed to Phase 0.

---

## Mode Config

### Mode 1 — LOCAL

Ask:
```
LOCAL MODE — I need a few details:

1. Plugin slug? (e.g. wp-dark-mode)
2. Plugin directory path?
3. Local site URL? (e.g. http://myplugin.local or http://localhost:10010)
4. WP admin username?
5. WP admin password?
6. Browser to test in? (chromium / firefox / webkit — default: chromium)
7. QA output directory? (where to write test files)
8. Required plugins to activate? (comma-separated slugs, blank if none)
9. Pro plugin path? (blank if none)
10. PHP version? (default: 8.1)
11. Node version? (default: 20)
```

Generates: Full test suite targeting local site. `.env.example` + `.env` (local only, gitignored). Playwright config with `baseURL = process.env.WP_BASE_URL`.

### Mode 2 — LIVE (remote/staging)

Ask:
```
LIVE MODE — I need a few details:

1. Plugin slug?
2. Plugin directory path?
3. Staging/live site URL? (e.g. https://testenv.wppool.dev/)
4. WP admin username?
5. WP admin password?
6. QA output directory?
7. Required plugins active on staging? (comma-separated, blank if pre-installed)
8. Notification on failure? (email / slack / none)
   If email: SMTP host, port, from address, to address
   If Slack: webhook URL or channel
9. Node version? (default: 20)
10. CI trigger branches? (default: main,develop,master)
```

Generates: Playwright test suite + GitHub Actions workflow. Credentials go in GitHub Secrets — NEVER in code. On push to trigger branches, runs tests against the remote site. Failure sends email/Slack notification (matching wpdarkmode-e2e pattern).

### Mode 3 — DOCKER + CI/CD

Ask:
```
DOCKER + CI/CD MODE — I need a few details:

1. Plugin slug?
2. Plugin directory path?
3. WordPress version? (default: latest)
4. PHP version? (default: 8.1)
5. MySQL version? (default: 8.0)
6. Node version? (default: 20)
7. QA output directory?
8. Required plugins to install? (WP.org slugs, comma-separated)
9. Local plugin to mount? (path to plugin zip or folder, blank if from WP.org)
10. CI trigger branches? (default: main,develop)
11. Notification on failure? (email / slack / none)
```

Generates: `Dockerfile`, `docker-compose.yml`, `docker-compose.ci.yml`, startup scripts, full GitHub Actions pipeline. Tests run inside Docker — fresh WP + DB every run, no shared state between runs.

---

## Invocation Modes

| Command | Action |
|---------|--------|
| `/qa-wordpress` | Full first run — mode selection + setup + discover + plan + all layers + run + report |
| `/qa-wordpress run` | Run existing tests without regenerating |
| `/qa-wordpress update <feature>` | Regenerate + rerun tests for one feature only |
| `/qa-wordpress unit` | PHPUnit + WPUnit only |
| `/qa-wordpress api` | REST API tests only |
| `/qa-wordpress e2e` | Playwright E2E only |
| `/qa-wordpress jest` | Jest component tests only |
| `/qa-wordpress visual` | Visual regression snapshots only |
| `/qa-wordpress a11y` | Accessibility (axe-core WCAG 2.1) only |
| `/qa-wordpress perf` | Performance (Lighthouse CI + budgets) only |
| `/qa-wordpress mutation` | Infection PHP mutation testing only |
| `/qa-wordpress regression` | Regression smoke suite only |
| `/qa-wordpress plan` | Update test-plan.md only |
| `/qa-wordpress setup` | Environment setup only |
| `/qa-wordpress review <path>` | Audit existing test suite, report issues, fix them |
| `/qa-wordpress ci` | Generate/update GitHub Actions workflow only |
| `/qa-wordpress docker` | Generate/update Docker config only |

---

## QA Repo Structure

```
{plugin-slug}-qa/
├── {plugin-slug}/
│   ├── tests/
│   │   ├── unit/                ← PHPUnit — pure PHP, no WP
│   │   │   ├── bootstrap.php
│   │   │   └── {ClassName}Test.php
│   │   ├── integration/         ← WPUnit — WP loaded, real DB
│   │   │   ├── bootstrap.php
│   │   │   └── {Feature}Test.php
│   │   ├── api/                 ← REST endpoint tests
│   │   │   ├── bootstrap.php
│   │   │   └── {Feature}RestTest.php
│   │   ├── regression/          ← Smoke tests for critical paths
│   │   │   └── {Feature}RegressionTest.php
│   │   └── e2e/
│   │       ├── fixtures/
│   │       │   ├── auth.setup.ts
│   │       │   ├── factories/   ← test data factories
│   │       │   └── helpers/     ← page helpers
│   │       ├── specs/
│   │       │   └── {feature}.spec.ts
│   │       └── playwright.config.ts
│   ├── jest/
│   │   ├── __mocks__/
│   │   ├── __tests__/
│   │   └── jest.config.js
│   ├── bin/
│   │   └── install-wp-tests.sh
│   ├── docker/                  ← MODE 3 only
│   │   ├── Dockerfile
│   │   ├── docker-compose.yml
│   │   ├── docker-compose.ci.yml
│   │   └── scripts/
│   │       ├── entrypoint.sh
│   │       └── wait-for-wp.sh
│   ├── pages/                   ← Page Object Model classes
│   │   ├── CommonFunctions.ts   ← Shared navigation + helpers
│   │   └── {Feature}Page.ts     ← One POM per feature
│   ├── config/
│   │   └── global-setup.ts      ← Auth once, reuse session
│   ├── phpunit.xml
│   ├── package.json
│   ├── .env.example             ← ALWAYS commit; never commit .env
│   ├── .nvmrc                   ← Node version pin
│   └── tsconfig.json
├── QA Docs/
│   ├── qa-config.json
│   ├── feature-map.json
│   ├── test-plan.md
│   └── test-results/
└── .github/
    └── workflows/
        └── qa.yml
```

---

## Phase 0 — Config (first run only)

Save answers from Mode Config to `QA Docs/qa-config.json`:

```json
{
  "plugin_slug": "wp-dark-mode",
  "plugin_path": "C:/path/to/wp-content/plugins/wp-dark-mode",
  "pro_plugin_path": "",
  "wp_url": "http://myplugin.local",
  "wp_admin_user": "admin",
  "wp_admin_pass": "STORED_IN_ENV_NOT_HERE",
  "qa_repo_path": "C:/path/to/wp-dark-mode-qa",
  "required_plugins": ["woocommerce"],
  "php_version": "8.1",
  "node_version": "20",
  "automation_mode": "local",
  "browser": "chromium",
  "ci_branches": ["main", "develop"],
  "notification": "email"
}
```

Write `{plugin-slug}/.nvmrc` with the Node version. Write `.env.example` — NEVER write `.env` with real credentials in it.

---

## Phase 1 — Environment Setup

Read sub-skill: `sub-skills/qa-setup.md`

For Mode 3 (Docker), also read: `sub-skills/qa-docker.md` (see Docker section below).

---

## Phase 2 — Discover

Read sub-skill: `sub-skills/qa-discover.md`

---

## Phase 3 — Plan

Read sub-skill: `sub-skills/qa-plan.md`

---

## Phase 4 — Generate Tests (parallel subagents)

Spawn simultaneously:
- Subagent A: `sub-skills/qa-unit.md` — PHPUnit + WPUnit
- Subagent B: `sub-skills/qa-api.md` — REST API tests
- Subagent C: `sub-skills/qa-e2e.md` — Playwright E2E
- Subagent D: `sub-skills/qa-jest.md` — React/JS component tests
- Subagent E: `sub-skills/qa-regression.md` — Smoke suite
- Subagent F: `sub-skills/qa-visual.md` — Visual regression snapshots
- Subagent G: `sub-skills/qa-accessibility.md` — axe-core WCAG 2.1

After all complete, run sequentially:
- `sub-skills/qa-performance.md` — Lighthouse CI config
- `sub-skills/qa-mutation.md` — Infection PHP config (generates config, runs separately)

---

## Phase 5 — CI/CD

Read sub-skill: `sub-skills/qa-ci.md`

**Mode 1 (LOCAL):** No CI generated by default. Optionally generate GitHub Actions if user asks.

**Mode 2 (LIVE):** Generate full GitHub Actions workflow. Tests run against `secrets.WP_STAGING_URL` on push to CI branches. Email/Slack notification on failure.

**Mode 3 (DOCKER):** Generate Docker Compose + GitHub Actions. Tests spin up fresh WordPress container each run. No external site dependency.

---

## Phase 6 — Run

Read sub-skill: `sub-skills/qa-runner.md`

---

## Phase 7 — Report

```
╔══════════════════════════════════════════╗
║         QA RESULTS — {plugin} {version}  ║
╠══════════════╦══════╦════════╦═══════════╣
║ Layer        ║ Total║ Passed ║ Failed    ║
╠══════════════╬══════╬════════╬═══════════╣
║ Unit         ║  24  ║  24    ║  0  ✅    ║
║ Integration  ║  18  ║  17    ║  1  ❌    ║
║ API          ║  31  ║  31    ║  0  ✅    ║
║ Regression   ║   8  ║   8    ║  0  ✅    ║
║ E2E          ║  12  ║  11    ║  1  ❌    ║
║ Jest         ║   9  ║   9    ║  0  ✅    ║
╠══════════════╬══════╬════════╬═══════════╣
║ TOTAL        ║ 102  ║ 100    ║  2        ║
╚══════════════╩══════╩════════╩═══════════╝
```

---

## Mode-Specific Patterns

### LIVE Mode — Playwright Config

Mirrors the wpdarkmode-e2e pattern: tests run against a hosted staging site, credentials from `.env`, session stored once via `global-setup.ts`, email on CI failure.

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
dotenv.config();

export default defineConfig({
    testDir: './specs',
    timeout: 5 * 60 * 1000,
    expect: { timeout: 2 * 60 * 1000 },
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: [['html', { outputFolder: 'artifacts/html-report' }]],
    globalSetup: './config/global-setup.ts',
    use: {
        baseURL: process.env.WP_BASE_URL,
        headless: true,
        viewport: { width: 1280, height: 720 },
        storageState: 'artifacts/storage-states/admin.json',
        actionTimeout: 20_000,
        trace: process.env.CI ? 'retain-on-failure' : 'off',
        screenshot: 'only-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
```

```typescript
// config/global-setup.ts — authenticate once, reuse session
import { request, type FullConfig } from '@playwright/test';
import { RequestUtils } from '@wordpress/e2e-test-utils-playwright';
import path from 'path';
import * as dotenv from 'dotenv';
dotenv.config();

export default async function globalSetup(config: FullConfig) {
    const { storageState, baseURL } = config.projects[0].use;
    const storageStatePath = typeof storageState === 'string' ? storageState : undefined;
    const requestContext = await request.newContext({ baseURL });
    const requestUtils = new RequestUtils(requestContext, { storageStatePath });
    await requestUtils.setupRest();
    await requestContext.dispose();
}
```

```
# .env — NEVER commit this file
WP_BASE_URL=https://your-staging-site.com/
WP_USERNAME=admin
WP_PASSWORD=your-password
```

```
# .env.example — ALWAYS commit this file
WP_BASE_URL=https://your-staging-site.com/
WP_USERNAME=admin
WP_PASSWORD=change_me
```

### LIVE Mode — GitHub Actions CI

```yaml
# .github/workflows/playwright.yml
name: Playwright Tests

on:
  push:
    branches: [main, develop, master]
  pull_request:
    branches: [main, develop, master]
  workflow_dispatch:

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  run-tests:
    runs-on: ubuntu-latest
    timeout-minutes: 30

    steps:
      - uses: actions/checkout@v4

      - name: Read .nvmrc
        id: nvm
        run: echo "NODE_VERSION=$(cat .nvmrc)" >> $GITHUB_ENV

      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium

      - name: Run Playwright tests
        id: playwright
        run: npx playwright test --reporter=html
        continue-on-error: true
        env:
          WP_BASE_URL: ${{ secrets.WP_STAGING_URL }}
          WP_USERNAME: ${{ secrets.WP_ADMIN_USER }}
          WP_PASSWORD: ${{ secrets.WP_ADMIN_PASS }}
          CI: true

      - name: Upload report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: artifacts/html-report/
          retention-days: 30

      - name: Upload traces on failure
        uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-traces
          path: artifacts/test-results/
          retention-days: 7

      # Email on failure — uses GitHub Secrets for SMTP credentials
      - name: Send failure notification
        if: ${{ steps.playwright.outcome == 'failure' && vars.NOTIFY_ON_FAILURE == 'email' }}
        uses: dawidd6/action-send-mail@v3
        with:
          server_address: ${{ secrets.SMTP_HOST }}
          server_port: ${{ secrets.SMTP_PORT }}
          username: ${{ secrets.SMTP_USERNAME }}
          password: ${{ secrets.SMTP_PASSWORD }}
          from: no-reply@yourplugin.com
          to: ${{ secrets.NOTIFY_EMAIL }}
          subject: "E2E Test FAILED — ${{ github.repository }} @ ${{ github.ref_name }}"
          body: |
            Playwright tests failed on ${{ github.ref_name }}.
            Commit: ${{ github.sha }}
            Actor: ${{ github.actor }}
            See: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
```

**Required GitHub Secrets for LIVE mode:**

| Secret | Value |
|--------|-------|
| `WP_STAGING_URL` | Staging site URL |
| `WP_ADMIN_USER` | WP admin username |
| `WP_ADMIN_PASS` | WP admin password |
| `SMTP_HOST` | SMTP server (e.g. smtp.gmail.com) |
| `SMTP_PORT` | SMTP port (587) |
| `SMTP_USERNAME` | SMTP auth username |
| `SMTP_PASSWORD` | SMTP auth password or app password |
| `NOTIFY_EMAIL` | Email address to notify |

### DOCKER + CI/CD Mode

#### docker-compose.yml

```yaml
version: '3.8'

services:
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: wordpress_test
      MYSQL_USER: wp_user
      MYSQL_PASSWORD: wp_pass
    volumes:
      - db_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5

  wordpress:
    image: wordpress:php8.1-apache
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "8080:80"
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_USER: wp_user
      WORDPRESS_DB_PASSWORD: wp_pass
      WORDPRESS_DB_NAME: wordpress_test
      WORDPRESS_DEBUG: 1
    volumes:
      - ./wp-content/plugins/{plugin-slug}:/var/www/html/wp-content/plugins/{plugin-slug}
      - wp_data:/var/www/html

  wp-setup:
    image: wordpress:cli-php8.1
    depends_on:
      wordpress:
        condition: service_started
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_USER: wp_user
      WORDPRESS_DB_PASSWORD: wp_pass
      WORDPRESS_DB_NAME: wordpress_test
    volumes:
      - wp_data:/var/www/html
      - ./docker/scripts:/scripts
    command: /scripts/setup-wp.sh

  playwright:
    build:
      context: .
      dockerfile: docker/Dockerfile
    depends_on:
      wp-setup:
        condition: service_completed_successfully
    environment:
      WP_BASE_URL: http://wordpress
      WP_USERNAME: admin
      WP_PASSWORD: admin
      CI: true
    volumes:
      - ./tests:/app/tests
      - ./playwright-report:/app/playwright-report
      - ./artifacts:/app/artifacts

volumes:
  db_data:
  wp_data:
```

#### docker/Dockerfile

```dockerfile
FROM mcr.microsoft.com/playwright:v1.40.0-jammy

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN npx playwright install chromium

CMD ["npx", "playwright", "test", "--reporter=html"]
```

#### docker/scripts/setup-wp.sh

```bash
#!/bin/bash
set -e

# Wait for WordPress to be ready
until wp core is-installed --path=/var/www/html --allow-root 2>/dev/null; do
    echo "Waiting for WordPress..."
    sleep 2
done

# Install + configure WordPress
wp core install \
    --path=/var/www/html \
    --url="http://wordpress" \
    --title="QA Test Site" \
    --admin_user=admin \
    --admin_password=admin \
    --admin_email=qa@test.com \
    --skip-email \
    --allow-root

# Activate plugin under test
wp plugin activate {plugin-slug} --path=/var/www/html --allow-root

# Activate any required plugins
# wp plugin install woocommerce --activate --path=/var/www/html --allow-root

echo "WordPress setup complete."
```

#### docker-compose.ci.yml (used in GitHub Actions)

```yaml
version: '3.8'

services:
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: wordpress_test
      MYSQL_USER: wp_user
      MYSQL_PASSWORD: wp_pass
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5

  wordpress:
    image: wordpress:php8.1-apache
    depends_on:
      db:
        condition: service_healthy
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_USER: wp_user
      WORDPRESS_DB_PASSWORD: wp_pass
      WORDPRESS_DB_NAME: wordpress_test
    volumes:
      - ./wp-content/plugins/{plugin-slug}:/var/www/html/wp-content/plugins/{plugin-slug}

  playwright:
    build:
      context: .
      dockerfile: docker/Dockerfile
    depends_on:
      - wordpress
    environment:
      WP_BASE_URL: http://wordpress
      WP_USERNAME: admin
      WP_PASSWORD: admin
      CI: true
    volumes:
      - ./playwright-report:/app/playwright-report
      - ./artifacts:/app/artifacts
```

#### GitHub Actions for Docker Mode

```yaml
# .github/workflows/qa.yml
name: QA Tests (Docker)

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]
  workflow_dispatch:

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  e2e-docker:
    name: E2E Tests (Docker)
    runs-on: ubuntu-latest
    timeout-minutes: 30

    steps:
      - uses: actions/checkout@v4

      - name: Build and run tests
        run: docker compose -f docker-compose.ci.yml up --build --exit-code-from playwright

      - name: Upload Playwright report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30

      - name: Upload artifacts on failure
        uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: test-artifacts
          path: artifacts/
          retention-days: 7
```

---

## Page Object Model (POM) Pattern

All generated POMs follow this structure — TypeScript, clear constructor, descriptive method names:

```typescript
// pages/FeaturePage.ts
import type { Page, Locator } from '@playwright/test';

export class FeaturePage {
    readonly page: Page;
    // All locators declared as class properties
    private readonly saveButton: Locator;
    private readonly settingsTab: Locator;

    constructor(page: Page) {
        this.page = page;
        this.saveButton = page.getByRole('button', { name: 'Save Changes' });
        this.settingsTab = page.getByRole('link', { name: 'Settings', exact: true });
    }

    async navigateToSettings(): Promise<void> {
        await this.page.goto(process.env.WP_BASE_URL + '/wp-admin/');
        await this.settingsTab.click();
        await this.page.waitForLoadState('networkidle');
    }

    async saveChanges(): Promise<void> {
        await this.saveButton.waitFor({ state: 'visible' });
        await this.saveButton.click();
        await this.page.waitForResponse(r => r.url().includes('/wp-json/') && r.status() === 200);
    }
}
```

```typescript
// pages/CommonFunctions.ts — shared across all specs
import type { Page } from '@playwright/test';
import * as dotenv from 'dotenv';
dotenv.config();

export class CommonFunctions {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async navigateToAdminPage(slug: string): Promise<void> {
        await this.page.goto(`${process.env.WP_BASE_URL}/wp-admin/admin.php?page=${slug}`);
        await this.page.waitForLoadState('networkidle');
    }

    async navigateToFrontend(path = '/'): Promise<void> {
        await this.page.goto(`${process.env.WP_BASE_URL}${path}`);
        await this.page.waitForLoadState('networkidle');
    }

    async saveChanges(): Promise<void> {
        const saveBtn = this.page.getByRole('button', { name: 'Save Changes' });
        await saveBtn.waitFor({ state: 'visible' });
        await saveBtn.click();
        // Wait for actual network response, not a timeout
        await this.page.waitForResponse(r => r.url().includes('/wp-json/') && r.status() === 200, { timeout: 15_000 });
    }

    async isDarkModeActive(): Promise<boolean> {
        return this.page.evaluate(() =>
            document.documentElement.hasAttribute('data-wp-dark-mode-active')
        );
    }

    async activateDarkModeIfNeeded(): Promise<void> {
        const active = await this.isDarkModeActive();
        if (!active) {
            const toggle = this.page.locator('[data-testid="dark-mode-toggle"]:visible').first();
            await toggle.waitFor({ state: 'visible' });
            await toggle.click();
            // Wait for DOM attribute change, not a timeout
            await this.page.waitForFunction(() =>
                document.documentElement.hasAttribute('data-wp-dark-mode-active')
            );
        }
    }
}
```

---

## Code Review Mode (`/qa-wordpress review <path>`)

Read sub-skill: `sub-skills/qa-review.md`

Points at an existing test repo, audits it against senior QA standards, reports issues by severity, then fixes them.

**Auto-detects and fixes:**
- Hardcoded credentials in `.env` committed to repo → move to `.env.example` + GitHub Secrets
- Mixed ES6/CommonJS modules → standardize to ES modules + TypeScript
- `waitForTimeout()` / `sleep()` calls → replace with proper `waitForResponse` / `waitForSelector`
- Fragile XPath/nth-child/CSS-class selectors → `data-testid` selectors
- Typos in file/method names
- Missing PHPUnit/WPUnit layers (E2E-only suites)
- Missing `.nvmrc` file
- Missing test data cleanup (orphaned test data)
- Duplicate navigation code → shared fixtures/helpers
- No test data factory → generate factory pattern
- Hardcoded product IDs, category IDs, URLs → `process.env.VAR`
- Missing CI artifact upload
- Serial-only E2E when parallelization is safe
- `html-report/` committed to repo → add to `.gitignore`
- Unused dependencies in `package.json`

---

## Senior QA Engineering Principles

These apply to ALL generated and reviewed code:

### Security

- Credentials ONLY via environment variables — never hardcoded, never in repo
- `.env.example` committed, `.env` in `.gitignore`
- GitHub Actions uses `secrets.*` for all sensitive values
- REST API tests always verify auth (401/403) before happy path
- Test users created/deleted per test — never reuse shared test accounts
- SMTP credentials for notifications use GitHub Secrets — never hardcoded in workflow

### Selector Discipline (Playwright/Jest)

- `data-testid` for interactive elements that need test targeting
- Role-based (`getByRole`) acceptable for stable semantic elements (buttons, links, headings)
- Never: CSS classes as test hooks, XPath with indices, nth-child, text content alone for actions
- Format: `data-testid="kebab-case-descriptive-name"`
- If `data-testid` missing from plugin source → note it as a task to add to the plugin

### Wait Strategy

- Never `waitForTimeout()` or `page.waitForTimeout(N)` — these are flake factories
- After actions that trigger API calls: `page.waitForResponse(url => url.includes('/endpoint'))`
- After navigation on React/SPA pages: `page.waitForLoadState('networkidle')`
- For DOM state changes: `page.waitForFunction(() => condition)`
- For element visibility: `locator.waitFor({ state: 'visible' })`

### Test Data

- Factory pattern for all test data creation
- `beforeAll`/`afterAll` for data that can be shared per describe block
- `beforeEach`/`afterEach` for data that must be fresh per test
- Always clean up in `afterAll` — even on failure (use `.catch(() => {})`)
- Never hardcode IDs — create data dynamically, store ID in variable

### Code Organization

- One spec file per feature (not one giant file)
- Shared auth setup in `config/global-setup.ts` or `fixtures/auth.setup.ts` — login once, reuse session
- Common helpers in `pages/CommonFunctions.ts` — navigation, save, toggle patterns
- All files in TypeScript (`.ts`) — no mixing `.js` and `.ts` in specs
- Page objects max ~200 lines — split by sub-feature if larger

### Naming (PHP)

```
Class:  {ClassName}Test
Method: test_{what}_{condition}
Examples:
  test_toggle_dark_mode_saves_option_to_database
  test_rest_endpoint_returns_401_for_unauthenticated_request
  test_color_preset_applies_correct_css_variables
```

### Naming (TS/JS)

```
describe: feature name in plain English
test:     'should {verb} when {condition}'
Examples:
  test('should save color preset when form is submitted')
  test('should show error when API returns 500')
```

### PHP Test Structure

```php
/** @test */
public function it_archives_order_when_valid_order_id_provided(): void {
    // Arrange
    $order = $this->factory->post->create(['post_type' => 'shop_order']);

    // Act
    $result = $this->sut->archive_order($order);

    // Assert
    $this->assertTrue($result);
    $this->assertEquals('archived', get_post_meta($order, '_status', true));
}
```

### TypeScript Test Structure

```typescript
test('should archive order when archive button is clicked', async ({ page }) => {
    // Arrange
    const orderId = await OrderFactory.create(page);

    // Act
    await page.locator(`[data-testid="archive-btn-${orderId}"]`).click();
    await page.waitForResponse(r => r.url().includes('/archive') && r.status() === 200);

    // Assert
    await expect(page.locator(`[data-order-id="${orderId}"]`)).not.toBeVisible();

    // Cleanup
    await OrderFactory.delete(orderId).catch(() => {});
});
```

---

## Rules

- Step 0 (mode selection) ALWAYS runs before any config or code is written
- Read `QA Docs/qa-config.json` first — never hardcode paths or credentials
- All generated tests run immediately — no TODO stubs, no placeholder assertions
- REST API tests always test auth FIRST (401, 403) before happy path
- Playwright tests always create test data dynamically — never assume data exists
- Playwright tests always clean up — no orphaned test data
- PHPUnit coverage target: 80% line coverage on pure PHP classes
- API coverage target: 100% of REST endpoints × all status codes
- `waitForTimeout` is never acceptable — always use event-based waits
- POM classes cap at ~200 lines; split by sub-feature beyond that
- `.env` is never committed; `.env.example` always is
- Follow conventions in `references/test-conventions.md`
- Follow selector rules in `references/selector-guide.md`
