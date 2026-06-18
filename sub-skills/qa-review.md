# QA Review — Existing Test Suite Auditor

Audits an existing test codebase against senior QA engineering standards. Reports issues by severity. Fixes them.

---

## How to Run

```
/qa-wordpress review C:\path\to\test-repo
```

---

## Audit Checklist

Run every check below. Mark each PASS / FAIL / WARNING.

### Security (CRITICAL — fix immediately)

| Check | How to detect | Fix |
|-------|--------------|-----|
| Credentials in `.env` committed to repo | `git log --all -- .env` or check `.gitignore` | Move to `.env.example`, add `.env` to `.gitignore`, rotate credentials |
| Hardcoded passwords/usernames in source | `grep -r "password\|WP_PASS\|admin123" --include="*.js" --include="*.ts" --include="*.php"` | Replace with `process.env.VAR_NAME` |
| Hardcoded base URLs in source | `grep -r "http://" --include="*.spec.*"` | Replace with `process.env.WP_BASE_URL` |
| Secrets in CI workflow | Check `.github/workflows/*.yml` for hardcoded values | Move to `secrets.*` |

### Selector Quality (HIGH)

| Check | How to detect | Fix |
|-------|--------------|-----|
| XPath with numeric indices | `grep -r "nth()\\|\\[\\d\\+\\]\\|name()='svg'" --include="*.js"` | Replace with `data-testid` |
| nth-child/nth-of-type selectors | `grep -r "nth-child\\|nth-of-type" --include="*.js"` | Replace with `data-testid` |
| CSS class-based selectors for test targeting | `grep -r "locator('\\." --include="*.js"` | Replace with `data-testid` |
| Text-only selectors that can change | `grep -r "getByText\|text=" --include="*.spec.*"` | Use `data-testid` for actions, text only for assertions |

### Wait Strategy (HIGH)

| Check | How to detect | Fix |
|-------|--------------|-----|
| `waitForTimeout` / `sleep` calls | `grep -r "waitForTimeout\|setTimeout\|sleep(" --include="*.js" --include="*.ts"` | Replace with `waitForResponse` or `waitForSelector` |
| No `networkidle` wait on SPAs | Check SPA pages — do they `waitForLoadState('networkidle')`? | Add after `page.goto()` for React/Vue pages |

### Module System Consistency (MEDIUM)

| Check | How to detect | Fix |
|-------|--------------|-----|
| Mixed `require()` and `import` | Scan `.js` files for both patterns | Standardize to ES modules + TypeScript |
| `.js` spec files alongside `.ts` config | Check file extensions in `specs/` | Convert specs to TypeScript |
| CommonJS in TypeScript files | `grep -r "require(" --include="*.ts"` | Replace with `import` |

### Test Data (HIGH)

| Check | How to detect | Fix |
|-------|--------------|-----|
| Hardcoded product/post/category IDs | `grep -r "product_id.*[0-9]\|category.*[0-9]" --include="*.spec.*"` | Create via factory, store in variable |
| No cleanup in `afterAll`/`afterEach` | Check specs — do they delete created data? | Add cleanup with `.catch(() => {})` |
| Missing `beforeAll`/`afterAll` for shared data | Check if data created in every test | Move to `beforeAll` where safe |

### File & Method Naming (MEDIUM)

| Check | How to detect | Fix |
|-------|--------------|-----|
| Typos in file names | Manual scan + spell check | Rename files |
| Non-standard method naming | Check against conventions in `references/test-conventions.md` | Rename methods |
| POM class names don't match feature | Compare class name to file name | Align |

### Missing Test Layers (HIGH)

| Check | What to look for | Action |
|-------|-----------------|--------|
| No PHPUnit tests | Is there a `tests/unit/` directory with `.php` files? | Generate via `sub-skills/qa-unit.md` |
| No REST API tests | Is there a `tests/api/` directory? | Generate via `sub-skills/qa-api.md` |
| No regression smoke suite | Is there a `tests/regression/` directory? | Generate via `sub-skills/qa-regression.md` |
| E2E-only suite | If only Playwright tests exist | Note: add PHPUnit as separate initiative |

### CI/CD Quality (MEDIUM)

| Check | How to detect | Fix |
|-------|--------------|-----|
| No `.nvmrc` file | `test -f .nvmrc` | Create with Node version |
| No artifact upload | Check workflow for `actions/upload-artifact` | Add — see `sub-skills/qa-ci.md` |
| Email with hardcoded SMTP creds | Check workflow for `dawidd6/action-send-mail` with embedded creds | Move to secrets |
| No Node version pinned | Check `actions/setup-node` — does it have `node-version`? | Read from `.nvmrc` |
| `html-report/` committed to repo | Check `.gitignore` | Add to `.gitignore` |

### Code Duplication (LOW)

| Check | What to look for | Fix |
|-------|-----------------|-----|
| Same navigation logic in 5+ POMs | Methods like `navigateTo*` copy-pasted | Extract to shared helper |
| Same toggle logic repeated | `click → waitForResponse → expect` repeated | Extract to shared helper |
| Same login steps in multiple specs | Login in every spec file | Use `auth.setup.ts` fixture once |

---

## Audit Report Format

Print after scanning:

```
═══════════════════════════════════════════════
QA AUDIT REPORT — {repo-name}
Scanned: {date} | Files: {count} | Tests: {count}
═══════════════════════════════════════════════

🔴 CRITICAL (fix before any other work)
  SEC-001: .env with real credentials committed to repo
           File: .env | Credentials: WP_PASSWORD exposed
           Fix: Remove from git history, add to .gitignore, rotate password

🟠 HIGH (fix this sprint)
  SEL-001: 14 fragile nth-child selectors found
           Files: switchSettings.js (8), colorPresets.js (4), accessibility.js (2)
           Example: div:nth-child(3) > div:nth-child(2) > div > .relative
           Fix: Replace with data-testid attributes

  WAIT-001: 23 waitForTimeout() calls found
           Files: CommonFunctions.js (9), switchSettings.js (7), ...
           Fix: Replace with waitForResponse() / waitForSelector()

  DATA-001: Hardcoded product_id: 109, category_id: 21
           File: woocommerceExclude.js:34
           Fix: Create via factory in beforeAll, store in variable

  LAYER-001: No PHPUnit tests — E2E only
           Risk: PHP logic not tested in isolation
           Action: Generate unit/integration suite

🟡 MEDIUM
  MOD-001: Mixed CommonJS/ES6 modules
           13 files use require(), 11 files use import
           Fix: Standardize to ES modules + TypeScript

  NAME-001: 2 typos in file names
           performanceSettins.spec.js → performanceSettings.spec.js
           siteAnnimation.js → siteAnimation.js

  CI-001: Missing .nvmrc — Node version not pinned
          Fix: Create .nvmrc with node 20

  CI-002: No artifact upload in GitHub Actions
          Test reports not preserved on failure
          Fix: Add actions/upload-artifact step

🟢 LOW
  DUP-001: Navigation logic duplicated across 18 POMs
           Extract to fixtures/helpers/navigation.ts

═══════════════════════════════════════════════
SUMMARY: 1 Critical, 4 High, 4 Medium, 1 Low
═══════════════════════════════════════════════
Fix Critical and High issues now? (y/n)
```

---

## Fix Mode

When user approves fixes:

1. **Critical first** — security issues, always fix
2. **High** — fix in priority order
3. **Medium/Low** — fix if time allows, otherwise document as tech debt

For each fix:
- Show what changed
- Explain why it's better
- Note if plugin source code needs a `data-testid` added (can't fix from test side alone)

---

## Reporting Missing `data-testid` Attributes

When fragile selectors must be replaced but `data-testid` doesn't exist in the plugin source:

```
⚠️  ACTION REQUIRED IN PLUGIN SOURCE

  The following elements need data-testid attributes added to the plugin's
  React/JS source before these selectors can be fixed:

  1. Switch style buttons (switchSettings.js)
     Current: div.relative > div:nth-child(N)
     Needed:  data-testid="switch-style-{index}"
     In plugin file: src/components/SwitchStylePicker.jsx (or similar)

  2. Color preset swatches (colorPresets.js)
     Current: //*[name()='svg'][16]
     Needed:  data-testid="color-preset-{name}"
     In plugin file: src/components/ColorPresets.jsx (or similar)

  These selectors WILL break on any DOM change. Add data-testid to the
  plugin source, then update these selectors.
```
