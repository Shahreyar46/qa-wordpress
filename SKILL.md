---
name: qa-wordpress
description: Senior QA engineer for ANY WordPress plugin. Auto-discovers features, writes comprehensive PHPUnit unit tests, WPUnit integration tests, REST API tests, Jest component tests (TypeScript, userEvent, coverage gates), Playwright E2E tests (factory pattern, data-testid, waitForResponse), visual regression tests (Playwright snapshots), accessibility tests (axe-core WCAG 2.1 AA), performance tests (Lighthouse CI, Core Web Vitals budgets), regression smoke suite, and mutation tests (Infection PHP). All code at senior QA level: AAA structure, security-first, test data factories, no hardcoded credentials, no fragile selectors, no waitForTimeout. Also reviews and improves existing QA codebases. CI/CD with PHP matrix, artifact upload, parallel jobs. Use whenever: writing tests, running QA, reviewing test quality, adding coverage, setting up automation, fixing flaky tests, auditing a test suite.
---

# QA WordPress — Senior QA Engineer Orchestrator

Full test automation for ANY WordPress plugin. Writes tests like a senior QA engineer — not just "does it work" but coverage of edge cases, auth/permissions, validation errors, data integrity, and regression guardrails.

Also reviews and improves existing QA codebases. When pointed at a test repo, identifies and fixes: fragile selectors, hardcoded credentials, mixed module systems, missing test layers, bad naming, race conditions, and CI/CD gaps.

---

## Invocation Modes

| Command | Action |
|---------|--------|
| `/qa-wordpress` | Full first run — setup + discover + plan + all layers + run + report |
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
│   ├── phpunit.xml
│   ├── package.json
│   ├── .env.example             ← NEVER commit .env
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

Ask if `QA Docs/qa-config.json` does not exist:

```
1. Plugin slug? (e.g. wp-dark-mode)
2. Plugin directory path?
3. Pro plugin path? (blank if none)
4. WordPress site URL? (e.g. http://plugin.local)
5. WP admin username + password?
6. QA repo path?
7. Required plugins to activate?
8. PHP version? (default: 8.0)
9. Node version? (default: 20)
```

Save to `QA Docs/qa-config.json`. Write `{plugin-slug}/.nvmrc` with the Node version. Write `{plugin-slug}/.env.example` — never write `.env` with real credentials.

---

## Phase 1 — Environment Setup

Read sub-skill: `sub-skills/qa-setup.md`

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

Generates `.github/workflows/qa.yml` with:
- Regression smoke (fast gate — every PR)
- PHPUnit matrix (PHP 7.4, 8.0, 8.1, 8.2)
- Jest coverage gate (80% threshold)
- Playwright E2E + visual regression + accessibility — on push only
- Lighthouse CI performance — on push only
- Mutation testing — weekly scheduled + `[mutation]` commit trigger
- Artifact upload for all reports, diffs, screenshots, traces
- GitHub Secrets for all credentials — never hardcoded
- `concurrency` cancel stale runs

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
- Hardcoded product IDs, category IDs, URLs
- Missing CI artifact upload
- Serial-only E2E when parallelization is safe

---

## Senior QA Engineering Principles

These apply to ALL generated and reviewed code:

### Security
- Credentials ONLY via environment variables — never hardcoded, never in repo
- `.env.example` committed, `.env` in `.gitignore`
- GitHub Actions uses `secrets.*` for all sensitive values
- REST API tests always verify auth (401/403) before happy path
- Test users created/deleted per test — never reuse shared test accounts

### Selector Discipline (Playwright/Jest)
- `data-testid` exclusively for interactive elements
- Never: CSS classes, XPath with indices, nth-child, text content alone
- Format: `data-testid="kebab-case-descriptive-name"`
- If `data-testid` missing from plugin source → note it as a task to add to the plugin

### Wait Strategy
- Never `waitForTimeout()` or `page.waitForTimeout(N)`
- Always wait for network: `page.waitForResponse(url => url.includes('/endpoint'))`
- Always wait for DOM: `page.waitForSelector('[data-testid="x"]')`
- Always `page.waitForLoadState('networkidle')` after navigation on SPAs

### Test Data
- Factory pattern for all test data creation
- `beforeAll`/`afterAll` for data that can be shared per describe block
- `beforeEach`/`afterEach` for data that must be fresh per test
- Always clean up in `afterAll` — even on failure (use `catch(() => {})`)
- Never hardcode IDs — create data dynamically, store ID in variable

### Code Organization
- One spec file per feature (not one giant file)
- Shared auth setup in `fixtures/auth.setup.ts` — login once, reuse session
- Common helpers in `fixtures/helpers/` — navigation, form submission, wait patterns
- All files in TypeScript (`.ts`) — no mixing `.js` and `.ts` in specs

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
    await OrderFactory.delete(orderId);
});
```

---

## Rules

- Read `QA Docs/qa-config.json` first — never hardcode paths or credentials
- All generated tests run immediately — no TODO stubs, no placeholder assertions
- REST API tests always test auth FIRST (401, 403) before happy path
- Playwright tests always create test data dynamically — never assume data exists
- Playwright tests always clean up — no orphaned test data
- PHPUnit coverage target: 80% line coverage on pure PHP classes
- API coverage target: 100% of REST endpoints × all status codes
- Follow conventions in `references/test-conventions.md`
- Follow selector rules in `references/selector-guide.md`
