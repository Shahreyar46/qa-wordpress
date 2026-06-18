# Selector Guide — Playwright & Jest

Rules for writing maintainable, non-fragile selectors.

---

## The Rule: data-testid First

Every interactive element tested by Playwright or Jest must have a `data-testid` attribute in the plugin's source code.

```html
<!-- Good — stable, intention-revealing -->
<button data-testid="archive-btn">Archive</button>
<input data-testid="color-preset-gold" type="radio" />
<div data-testid="switch-style-3">...</div>

<!-- Bad — breaks on style change, DOM reorder, text change -->
<button class="btn-primary">Archive</button>
<div class="relative > div:nth-child(3)">...</div>
<svg><!-- [16th svg on page] --></svg>
```

---

## Naming Format

```
data-testid="kebab-case-descriptive-name"
```

Descriptive = what the element IS or DOES, not what it looks like.

```
✅  data-testid="save-settings-btn"
✅  data-testid="dark-mode-toggle"
✅  data-testid="color-preset-gold"
✅  data-testid="switch-style-accessibility-3"
✅  data-testid="analytics-chart"
✅  data-testid="admin-panel-dark-mode-toggle"

❌  data-testid="btn-1"
❌  data-testid="div-wrapper"
❌  data-testid="the-blue-button"
❌  data-testid="item-16"
```

---

## Playwright Selector Patterns

```typescript
// ✅ Correct — data-testid
page.locator('[data-testid="archive-btn"]')
page.locator(`[data-testid="color-preset-${presetName}"]`)  // dynamic
page.locator('[data-testid="switch-style-3"]')

// ✅ Also OK for assertions — text selectors (not for actions)
expect(page.locator('[data-testid="success-notice"]')).toContainText('Saved')

// ✅ Role-based — for generic patterns when data-testid not feasible
page.getByRole('button', { name: 'Save Settings' })
page.getByRole('dialog').locator('[data-testid="confirm-btn"]')

// ❌ Never — fragile selectors
page.locator('div:nth-child(3) > div:nth-child(2) > .relative')  // breaks on DOM change
page.locator('//*[name()="svg"][16]')    // XPath index — meaningless and fragile
page.locator('.btn-primary')             // CSS class — changes with styling
page.locator('text=Archive')             // text changes with i18n / copy changes
```

---

## Dynamic Selectors (parametrized tests)

When testing multiple variants (color presets, switch styles, etc.):

```typescript
// Good — data-testid includes the variant identifier
const presets = ['gold', 'sapphire', 'fuchsia', 'rose'] as const;

for (const preset of presets) {
    test(`should apply ${preset} color preset`, async ({ page }) => {
        await page.locator(`[data-testid="color-preset-${preset}"]`).click();
        await page.locator('[data-testid="save-settings-btn"]').click();
        // Assert CSS variable applied
        const bg = await page.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue('--wp-dark-mode-primary')
        );
        expect(bg.trim()).not.toBe('');
    });
}
```

---

## When data-testid Doesn't Exist in Plugin Source

If the plugin source doesn't have `data-testid` attributes, you cannot use them in tests. Two options:

**Option A — Add to plugin source (preferred)**
Add `data-testid` to the React/JS component:
```jsx
// Before
<button className="btn-archive" onClick={handleArchive}>Archive</button>

// After
<button className="btn-archive" data-testid="archive-btn" onClick={handleArchive}>Archive</button>
```

**Option B — Use role selectors as fallback**
```typescript
// Fallback until data-testid added to source
page.getByRole('button', { name: /archive/i })
```

**Always note in the spec:**
```typescript
// TODO: Add data-testid="switch-style-{n}" to SwitchStylePicker.jsx
// Using role selector as fallback
const switchStyle = page.getByRole('radio', { name: /style 3/i });
```

---

## Wait Strategy — Never waitForTimeout

```typescript
// ✅ Wait for API response (most reliable)
await page.waitForResponse(
    r => r.url().includes('/wp-json/plugin/v1/settings') && r.status() === 200,
    { timeout: 10_000 }
);

// ✅ Wait for element state
await page.locator('[data-testid="success-notice"]').waitFor({ state: 'visible' });
await page.locator('[data-testid="loading-spinner"]').waitFor({ state: 'hidden' });

// ✅ Wait for navigation to settle (SPA pages)
await page.waitForLoadState('networkidle');

// ✅ Wait for selector (simpler cases)
await page.waitForSelector('[data-testid="result-table"]');

// ❌ Never — arbitrary time waits
await page.waitForTimeout(1000);  // fragile, slow, race-prone
await new Promise(r => setTimeout(r, 500));  // same problem
```

---

## Jest Selectors (React components)

```typescript
// ✅ Preferred
screen.getByTestId('archive-btn')
screen.queryByTestId('error-notice')

// ✅ Also good for accessibility testing
screen.getByRole('button', { name: /archive/i })
screen.getByLabelText('Enable dark mode')

// ❌ Avoid
container.querySelector('.btn-primary')  // CSS class
container.querySelector('div > div > button')  // structural
screen.getByText('Archive')  // text changes break tests
```
