# QA Accessibility — WCAG 2.1 Compliance Test Generator

Generates automated accessibility tests using axe-core via Playwright. Catches WCAG 2.1 AA violations, keyboard navigation issues, and aria attribute problems.

---

## Why Accessibility Testing

Senior QA engineers test accessibility because:
- Legal requirement in many markets (ADA, EN 301 549, EAA)
- WordPress.org plugin directory expects accessible plugins
- axe-core catches ~57% of WCAG issues automatically
- The other 43% needs manual testing — but automated baseline is essential

---

## Dependencies

Add to `package.json`:
```json
{
  "devDependencies": {
    "@axe-core/playwright": "^4.8.0"
  }
}
```

---

## File Structure

```
tests/e2e/
├── accessibility/
│   └── {feature}.a11y.spec.ts
```

---

## Core Template

```typescript
// tests/e2e/accessibility/{feature}.a11y.spec.ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { AUTH_FILE } from '../fixtures/auth.setup';
import { goToPluginSettings } from '../fixtures/helpers/navigation';

test.use({ storageState: AUTH_FILE });

test.describe('{Feature} Accessibility', () => {

    test('admin settings page has no WCAG 2.1 AA violations', async ({ page }) => {
        await goToPluginSettings(page, '#/{feature-route}');

        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
            .exclude('[data-testid="third-party-widget"]') // exclude known 3rd party issues
            .analyze();

        expect(results.violations).toEqual([]);
    });

    test('dark mode toggle is keyboard accessible', async ({ page }) => {
        await page.goto(process.env.WP_BASE_URL!);
        await page.waitForLoadState('networkidle');

        // Tab to the dark mode toggle
        await page.keyboard.press('Tab');
        let focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));

        // Keep tabbing until we reach the toggle (max 20 tabs)
        let attempts = 0;
        while (focused !== 'dark-mode-toggle' && attempts < 20) {
            await page.keyboard.press('Tab');
            focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
            attempts++;
        }

        expect(focused).toBe('dark-mode-toggle');

        // Activate with Enter/Space
        await page.keyboard.press('Enter');
        await expect(page.locator('html')).toHaveAttribute('data-wp-dark-mode-active', '');
    });

    test('color preset picker has sufficient contrast ratios', async ({ page }) => {
        await goToPluginSettings(page, '#/color-presets');

        const results = await new AxeBuilder({ page })
            .withTags(['wcag2aa'])
            .include('[data-testid="color-presets-container"]')
            .analyze();

        // Report violations clearly
        if (results.violations.length > 0) {
            const report = results.violations.map(v =>
                `${v.id}: ${v.description}\n  Nodes: ${v.nodes.map(n => n.target).join(', ')}`
            ).join('\n\n');
            expect.soft(results.violations, `A11y violations:\n${report}`).toEqual([]);
        }
    });

    test('settings form inputs have associated labels', async ({ page }) => {
        await goToPluginSettings(page);

        const results = await new AxeBuilder({ page })
            .withRules(['label', 'label-content-name-mismatch', 'form-field-multiple-labels'])
            .analyze();

        expect(results.violations).toEqual([]);
    });

    test('admin page headings are properly structured', async ({ page }) => {
        await goToPluginSettings(page);

        const results = await new AxeBuilder({ page })
            .withRules(['heading-order', 'page-has-heading-one', 'empty-heading'])
            .analyze();

        expect(results.violations).toEqual([]);
    });

    test('focus is visible on all interactive elements', async ({ page }) => {
        await goToPluginSettings(page);

        const results = await new AxeBuilder({ page })
            .withRules(['focus-order-semantics', 'scrollable-region-focusable'])
            .analyze();

        expect(results.violations).toEqual([]);
    });
});
```

---

## Accessibility Violation Reporter

```typescript
// fixtures/helpers/a11y.ts
import type { AxeResults } from 'axe-core';

export function formatA11yViolations(results: AxeResults): string {
    if (results.violations.length === 0) return 'No violations found.';

    return results.violations.map(v => [
        `❌ ${v.id} [${v.impact}]: ${v.description}`,
        `   Help: ${v.helpUrl}`,
        `   Nodes (${v.nodes.length}):`,
        ...v.nodes.slice(0, 3).map(n =>
            `     - ${n.target.join(' > ')}\n       ${n.failureSummary}`
        ),
    ].join('\n')).join('\n\n');
}
```

---

## Manual Accessibility Checklist

Automated tools catch ~57% of WCAG issues. For the rest, add these manual checks to `QA Docs/test-plan.md`:

```markdown
## Manual Accessibility Checks (per release)

### Keyboard Navigation
- [ ] All interactive elements reachable by Tab key
- [ ] Focus order is logical (top-left to bottom-right)
- [ ] No keyboard traps (can always Tab out of modals/dropdowns)
- [ ] Enter/Space activate buttons and toggles
- [ ] Escape closes modals and dropdowns

### Screen Reader (NVDA + Firefox or VoiceOver + Safari)
- [ ] Plugin name announced on admin page
- [ ] Toggle state announced ("Dark mode on/off")
- [ ] Error messages announced immediately
- [ ] Form field labels read correctly

### Color & Contrast
- [ ] All text meets 4.5:1 contrast ratio (AA)
- [ ] Large text meets 3:1 contrast ratio
- [ ] UI components meet 3:1 against background
- [ ] Dark mode itself meets contrast requirements

### Zoom & Resize
- [ ] Page usable at 200% zoom
- [ ] No horizontal scrolling at 320px viewport width
- [ ] Text scales with browser font size settings
```

---

## CI Integration

Add to `.github/workflows/qa.yml`:

```yaml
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
```

---

## Rules

- Always use `withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])` — covers all Level A and AA
- Always `.exclude()` known third-party widgets to avoid false positives
- Format violation output with `formatA11yViolations()` — raw axe output is unreadable
- Keyboard nav tests use real `page.keyboard.press()` — never simulate via JS
- `expect.soft()` for contrast tests — report all violations, not just first
- Run on every PR — accessibility regressions must be caught immediately
