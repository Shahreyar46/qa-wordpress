# Test Conventions

Naming, structure, and coverage rules all QA sub-skills must follow.

---

## PHP Test Naming

```
File:   {ClassName}Test.php
Class:  {ClassName}Test extends TestCase
Method: test_{what_it_does}_{condition}
        it_{does_something}_when_{condition}   ← (both accepted)
```

```php
// Good — reads like a sentence, tells you exactly what failed
public function test_archive_order_returns_false_when_order_not_found(): void
public function test_rest_endpoint_returns_401_for_unauthenticated_request(): void
public function test_color_preset_saves_correct_css_variables_to_options(): void
public function it_toggles_dark_mode_when_option_updated(): void

// Bad — vague, tells you nothing when it fails
public function test_archive(): void
public function test_rest(): void
public function testFeature1(): void
```

---

## TypeScript/JavaScript Test Naming (Playwright)

```
describe: feature name in plain English
test:     'should {verb} when {condition}'
```

```typescript
// Good
test.describe('Dark Mode Toggle', () => {
    test('should enable dark mode when toggle is clicked')
    test('should persist dark mode setting after page reload')
    test('should disable dark mode when toggled off')
    test('should show error notice when API returns 500')
})

// Bad
test.describe('toggle tests', () => {
    test('toggle works')
    test('test 1')
})
```

---

## Jest Test Naming (React components)

```
describe: component name (PascalCase) or feature name
it/test:  'should {verb} when {condition}'  OR  '{verbs} correctly'
```

```typescript
describe('ColorPresetPicker', () => {
    it('should render all 14 preset options')
    it('should call onSelect with preset name when clicked')
    it('should show loading state while saving')
    it('should display error message when API call fails')
})
```

---

## Test Structure: Arrange → Act → Assert (AAA)

Every test follows AAA. Label each section with a comment.

**PHP:**
```php
public function test_saves_setting_to_database(): void {
    // Arrange
    $value = 'enabled';

    // Act
    $this->sut->save_setting($value);

    // Assert — include failure message
    $this->assertSame(
        $value,
        get_option('plugin_setting_key'),
        'Setting was not persisted to the database'
    );
}
```

**TypeScript:**
```typescript
test('should save color preset when form submitted', async ({ page }) => {
    // Arrange
    await goToPluginSettings(page, '#/customization');

    // Act
    await page.locator('[data-testid="color-preset-gold"]').click();
    await page.locator('[data-testid="save-settings-btn"]').click();
    await waitForApiSuccess(page, '/settings');

    // Assert
    await expect(page.locator('[data-testid="settings-saved-notice"]')).toBeVisible();
});
```

---

## Selectors (Playwright + Jest)

Read `references/selector-guide.md` for full rules.

**Summary:**
- `data-testid` for all interactive elements
- Never: CSS classes, XPath with indices, nth-child
- Wait: `waitForResponse()` or `waitForSelector()` — never `waitForTimeout()`

---

## Coverage Targets

| Layer | Target | Metric |
|-------|--------|--------|
| Unit (PHPUnit) | 80% | Line coverage on pure PHP classes |
| Integration (WPUnit) | All DB ops, all hooks | Functional |
| API (REST) | 100% endpoints × all status codes | Endpoint × HTTP status |
| Regression | All critical features | Smoke: activate, core action, REST response |
| E2E | All critical + high priority features | Feature coverage |
| Jest | All components with user interactions | Component coverage |

---

## File Organization

```
tests/
├── unit/           ← PHPUnit — no WP, pure PHP
├── integration/    ← WPUnit — WP loaded, real DB
├── api/            ← WPUnit — REST endpoint tests
├── regression/     ← PHPUnit — smoke suite, fast
└── e2e/
    ├── fixtures/   ← auth setup, factories, helpers
    └── specs/      ← one spec per feature
```

One file per class/feature — not one giant file for everything.

---

## Required File Headers (PHP)

```php
<?php

declare(strict_types=1);

namespace {NS}\Tests\{Layer};
```

---

## Assertion Quality

Every assertion must have a failure message explaining WHY it should be true:

```php
// Good — failure message tells you what went wrong
$this->assertTrue($result, 'archive_order() should return true for valid order ID');
$this->assertCount(3, $posts, 'Expected 3 posts after bulk create');

// Bad — failure message is just the assertion restated
$this->assertTrue($result);  // "Failed asserting that false is true" ← unhelpful
```

---

## Security in Tests

- Never commit `.env` with real credentials
- Never hardcode passwords, usernames, or site URLs in test files
- All credentials via `process.env.VAR` (TS) or `getenv('VAR')` (PHP)
- REST API tests always verify 401/403 BEFORE testing happy path
- Test users created per test, deleted in tearDown
