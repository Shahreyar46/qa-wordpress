# qa-wordpress — Senior QA Engineer Skill for Claude Code

A Claude Code skill that acts as a senior QA engineer for any WordPress plugin.
Writes, runs, audits, and fixes full test automation suites across every layer.

Built and maintained by **Shahreyar** (WPPOOL).

---

## What It Does

Drop `/qa-wordpress` into any WordPress plugin project and get:

- **PHPUnit** unit tests (pure PHP, no WordPress loaded)
- **WPUnit** integration tests (real WordPress DB)
- **REST API** tests (all endpoints × all status codes including 401/403)
- **Jest** component tests (TypeScript, `userEvent`, coverage gates)
- **Playwright** E2E tests (factory pattern, `data-testid`, `waitForResponse` — no fragile selectors)
- **Visual regression** snapshots (Playwright)
- **Accessibility** tests (axe-core, WCAG 2.1 AA)
- **Performance** tests (Lighthouse CI, Core Web Vitals budgets)
- **Mutation testing** (Infection PHP, weekly cron)
- **Regression smoke suite** (fast gate for every PR)
- **GitHub Actions CI/CD** (PHP matrix 7.4–8.2, parallel jobs, artifact upload)

Also audits existing test suites (`/qa-wordpress review <path>`) and fixes everything it finds.

---

## Installation

This skill lives in your Claude Code skills directory. To use it:

1. Copy the `qa-wordpress/` folder to your Claude skills path:
   ```
   # Default paths:
   Windows:  C:\Users\<you>\.claude\skills\qa-wordpress\
   macOS:    ~/.claude/skills/qa-wordpress/
   ```

2. Restart Claude Code (or reload the window in the IDE extension).

3. Invoke it in any conversation: `/qa-wordpress`

---

## Usage

### First run on a new plugin

```
/qa-wordpress
```

Claude will ask config questions (plugin slug, paths, site URL, credentials), then
generate the full test suite and run it.

### Modes

| Command | What happens |
|---------|-------------|
| `/qa-wordpress` | Full run: setup + discover + plan + all test layers + CI + report |
| `/qa-wordpress run` | Run existing tests, no regeneration |
| `/qa-wordpress update <feature>` | Regenerate + rerun one feature only |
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
| `/qa-wordpress ci` | Generate/update GitHub Actions workflow only |
| `/qa-wordpress review <path>` | Audit existing test suite, report issues, fix them |

### Audit an existing test repo

```
/qa-wordpress review C:\path\to\my-plugin-qa
```

Produces a severity-ranked audit report (Critical / High / Medium / Low) then
fixes every issue it can. Outputs a `data-testid` requirements list for any
selectors that need changes in the plugin source.

---

## Skill File Structure

```
qa-wordpress/
├── SKILL.md                        ← Main orchestrator (Claude reads this)
├── README.md                       ← This file
├── sub-skills/
│   ├── qa-setup.md                 ← Environment setup
│   ├── qa-discover.md              ← Plugin feature discovery
│   ├── qa-plan.md                  ← Test plan generation
│   ├── qa-unit.md                  ← PHPUnit + WPUnit
│   ├── qa-api.md                   ← REST API tests
│   ├── qa-e2e.md                   ← Playwright E2E
│   ├── qa-jest.md                  ← Jest component tests
│   ├── qa-regression.md            ← Regression smoke suite
│   ├── qa-visual.md                ← Visual regression
│   ├── qa-accessibility.md         ← axe-core WCAG 2.1
│   ├── qa-performance.md           ← Lighthouse CI
│   ├── qa-mutation.md              ← Infection PHP
│   ├── qa-ci.md                    ← GitHub Actions CI/CD
│   ├── qa-runner.md                ← Run all tests
│   ├── qa-report.md                ← Results report
│   └── qa-review.md                ← Audit existing suite
├── references/
│   ├── test-conventions.md         ← Naming, AAA structure, PHP + TS patterns
│   ├── selector-guide.md           ← data-testid rules, forbidden selector patterns
│   └── feature-map-schema.md       ← JSON schema for feature discovery
└── templates/
    ├── playwright.config.ts        ← Parallel workers, Firefox, artifact paths
    ├── jest.config.js              ← Coverage gates, module aliases
    ├── phpunit.xml                 ← PHP matrix config
    └── github-workflow.yml         ← Full CI/CD with matrix + artifacts
```

---

## Senior QA Standards Enforced

Every generated and audited file follows these rules. No exceptions.

### Security
- Credentials only via environment variables — never hardcoded, never in repo
- `.env.example` committed; `.env` in `.gitignore`
- GitHub Actions uses `secrets.*` only
- REST API tests verify 401/403 before happy path
- Test users created and deleted per test

### Selectors (Playwright/Jest)
- `data-testid` exclusively for interactive elements
- Never: CSS classes, XPath with indices, nth-child, text-only
- Format: `data-testid="kebab-case-descriptive-name"`

### Wait Strategy
- No `waitForTimeout()` or `sleep()` anywhere
- Network waits: `waitForResponse(url => url.includes('/endpoint'))`
- DOM waits: `waitForSelector('[data-testid="x"]')`
- SPA navigation: `waitForLoadState('networkidle')`

### Test Data
- Factory pattern for all created data
- `beforeAll`/`afterAll` for shared data; `beforeEach`/`afterEach` for fresh data
- Always clean up in `afterAll`, even on failure (`catch(() => {})`)
- Never hardcode IDs — create dynamically, store in variable

### Naming
```
PHP:  test_{what}_{condition}
      e.g. test_toggle_dark_mode_saves_option_to_database

TS:   should {verb} when {condition}
      e.g. 'should save color preset when form is submitted'
```

---

## Real-World Usage

Skill was used to:

1. **Build archivemaster-qa** from scratch — 22 Jest files, 23 PHPUnit files,
   3 WPUnit files, 10 REST API files, 10 regression tests, 8 Playwright E2E specs.
   Pushed to `github.com/WPPOOL/archivemaster-qa`.

2. **Audit and upgrade wpdarkmode-e2e-automation** from intermediate to senior level —
   fixed 14 issues including committed credentials, serial-only workers, hardcoded URLs,
   `waitForTimeout` calls, CommonJS/ES6 mismatch, and typo filenames.

---

## Requirements

- Claude Code (CLI or IDE extension)
- Node.js 20+
- PHP 7.4+ (for PHPUnit tests)
- Composer (for PHPUnit/Infection)
- A running WordPress site (local or staging)

---

## Contributing

Improvements go in the relevant sub-skill file. To add a new test layer:
1. Create `sub-skills/qa-<layer>.md`
2. Add it to the Phase 4 parallel subagent list in `SKILL.md`
3. Add the invocation mode to the modes table in `SKILL.md` and this README

---

## Author

Shahreyar — WPPOOL  
GitHub: [Shahreyar46](https://github.com/Shahreyar46)
