# QA Visual — Visual Regression Test Generator

Generates Playwright snapshot-based visual regression tests. Catches CSS/UI changes before they reach production.

---

## When to Use

- After any CSS/styling change
- After React component refactors
- Before/after plugin updates
- Any feature that changes visual output (color presets, switch styles, dark mode toggle)

---

## How Visual Regression Works

1. **Baseline run** — take screenshot, save as `.png` snapshot
2. **Subsequent runs** — compare new screenshot pixel-by-pixel against baseline
3. **Diff threshold** — fail if pixel difference exceeds threshold (default: 0.2%)
4. **Update baseline** — `npx playwright test --update-snapshots` when intentional change

---

## File Structure

```
tests/e2e/
├── visual/
│   ├── snapshots/               ← committed baseline screenshots
│   │   ├── {feature}-light.png
│   │   └── {feature}-dark.png
│   └── {feature}.visual.spec.ts
```

---

## Template

```typescript
// tests/e2e/visual/{feature}.visual.spec.ts
import { test, expect } from '@playwright/test';
import { AUTH_FILE } from '../fixtures/auth.setup';
import { goToPluginSettings } from '../fixtures/helpers/navigation';

test.use({ storageState: AUTH_FILE });

test.describe('{Feature} Visual Regression', () => {

    test('admin settings page renders correctly', async ({ page }) => {
        await goToPluginSettings(page, '#/{feature-route}');

        // Mask dynamic content (timestamps, analytics numbers)
        await expect(page).toHaveScreenshot('{feature}-settings.png', {
            maxDiffPixelRatio: 0.002, // 0.2% tolerance
            mask: [
                page.locator('[data-testid="analytics-count"]'),
                page.locator('[data-testid="last-updated"]'),
            ],
            animations: 'disabled',
            fullPage: false,
        });
    });

    test('dark mode active state renders correctly', async ({ page }) => {
        await page.goto(process.env.WP_BASE_URL!);
        await page.waitForLoadState('networkidle');

        // Activate dark mode
        await page.locator('[data-testid="dark-mode-toggle"]').click();
        await page.waitForTimeout(300); // wait for CSS transition only

        await expect(page).toHaveScreenshot('{feature}-dark-active.png', {
            maxDiffPixelRatio: 0.002,
            animations: 'disabled',
            fullPage: true,
        });
    });

    test('color preset gold applies correct visual appearance', async ({ page }) => {
        await goToPluginSettings(page, '#/color-presets');

        await page.locator('[data-testid="color-preset-gold"]').click();
        await page.locator('[data-testid="save-settings-btn"]').click();

        await page.goto(process.env.WP_BASE_URL!);
        await page.waitForLoadState('networkidle');

        // Activate dark mode and screenshot
        await page.locator('[data-testid="dark-mode-toggle"]').click();
        await page.waitForTimeout(300);

        await expect(page).toHaveScreenshot('color-preset-gold-frontend.png', {
            maxDiffPixelRatio: 0.002,
            animations: 'disabled',
            clip: { x: 0, y: 0, width: 1280, height: 600 }, // above fold only
        });
    });
});
```

---

## playwright.config.ts additions

```typescript
// Add to existing config:
export default defineConfig({
    // ... existing config ...
    expect: {
        toHaveScreenshot: {
            maxDiffPixelRatio: 0.002,
            threshold: 0.2,
            animations: 'disabled',
        },
        toMatchSnapshot: {
            maxDiffPixelRatio: 0.002,
        },
    },
    snapshotDir: './tests/e2e/visual/snapshots',
    snapshotPathTemplate: '{snapshotDir}/{testFilePath}/{arg}{ext}',
});
```

---

## CI Integration

Add to `.github/workflows/qa.yml` under `e2e` job:

```yaml
- name: Run visual regression tests
  run: npx playwright test tests/e2e/visual/ --reporter=html
  env:
    WP_BASE_URL: ${{ secrets.WP_STAGING_URL }}
    WP_ADMIN_USER: ${{ secrets.WP_ADMIN_USER }}
    WP_ADMIN_PASS: ${{ secrets.WP_ADMIN_PASS }}
    CI: "true"

- name: Upload visual diff report
  uses: actions/upload-artifact@v4
  if: failure()
  with:
    name: visual-regression-diffs
    path: |
      test-results/
      playwright-report/
    retention-days: 14
```

---

## Baseline Management

**First time — generate baselines:**
```bash
npx playwright test tests/e2e/visual/ --update-snapshots
git add tests/e2e/visual/snapshots/
git commit -m "test: add visual regression baselines"
```

**After intentional UI change — update baselines:**
```bash
npx playwright test tests/e2e/visual/ --update-snapshots
git add tests/e2e/visual/snapshots/
git commit -m "test: update visual baselines after [describe change]"
```

**View diff on failure:**
Playwright generates diff images automatically. Check `playwright-report/` for side-by-side comparison.

---

## What to Generate Per Feature

For each feature in `feature-map.json` marked `"test_priority": "critical"` or `"high"`:

1. **Admin settings page** — screenshot in default state
2. **Dark mode active** — screenshot with dark mode enabled
3. **Key variant** — most important variant (e.g., default color preset, default switch style)

Do NOT screenshot every variant — that creates hundreds of brittle snapshots. Cover the critical visual state per feature.

---

## Rules

- Always `animations: 'disabled'` — animations cause flaky pixel diffs
- Always mask dynamic content — timestamps, counters, user-specific data
- Use `maxDiffPixelRatio: 0.002` (0.2%) — tight enough to catch regressions, loose enough to ignore antialiasing
- Commit snapshots to git — they ARE the test expectation
- Never use `--update-snapshots` in CI — only locally after intentional change
- Full-page screenshots only for pages with no infinite scroll
- `clip` to above-fold for pages with dynamic content below
