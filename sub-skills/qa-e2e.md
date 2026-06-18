# QA E2E — Playwright Browser Test Generator

Reads `QA Docs/feature-map.json` and `QA Docs/qa-config.json`. Generates TypeScript Playwright tests at senior QA engineer quality — real browser, real data, real cleanup.

---

## Key Principle

E2E tests simulate a REAL USER. They:
- Open the browser
- Log in (once — session reused)
- Navigate to the feature under test
- Create test data dynamically (never assume data exists)
- Perform the action
- Assert the outcome
- Clean up test data (always — even on failure)

---

## File Structure

```
tests/e2e/
├── fixtures/
│   ├── auth.setup.ts              ← login once, save session
│   ├── factories/
│   │   ├── post.factory.ts        ← WP post/page factory
│   │   ├── user.factory.ts        ← WP user factory
│   │   └── {entity}.factory.ts   ← one factory per entity type
│   └── helpers/
│       ├── navigation.ts          ← go to admin page helpers
│       ├── wait.ts                ← common wait patterns
│       └── form.ts                ← fill + submit helpers
├── specs/
│   └── {feature}.spec.ts         ← one file per feature
├── playwright.config.ts
└── tsconfig.json
```

---

## Auth Setup (runs once — session reused across all specs)

```typescript
// fixtures/auth.setup.ts
import { test as setup, expect } from '@playwright/test';
import path from 'path';
import * as dotenv from 'dotenv';
dotenv.config();

export const AUTH_FILE = path.join(__dirname, '../../.auth/admin.json');

setup('authenticate as admin', async ({ page }) => {
    await page.goto(process.env.WP_BASE_URL + '/wp-login.php');
    await page.locator('#user_login').fill(process.env.WP_ADMIN_USER!);
    await page.locator('#user_pass').fill(process.env.WP_ADMIN_PASS!);
    await page.locator('#wp-submit').click();
    await expect(page).toHaveURL(/wp-admin/);
    await page.context().storageState({ path: AUTH_FILE });
});
```

---

## Factory Pattern (test data)

```typescript
// fixtures/factories/post.factory.ts
import type { APIRequestContext } from '@playwright/test';

interface PostOptions {
    title?: string;
    type?: string;
    status?: string;
}

export class PostFactory {
    constructor(private request: APIRequestContext, private baseURL: string) {}

    async create(options: PostOptions = {}): Promise<number> {
        const resp = await this.request.post(`${this.baseURL}/wp-json/wp/v2/posts`, {
            data: {
                title: options.title ?? `QA Test Post ${Date.now()}`,
                type: options.type ?? 'post',
                status: options.status ?? 'publish',
            },
        });
        const post = await resp.json();
        if (!resp.ok()) throw new Error(`Failed to create post: ${JSON.stringify(post)}`);
        return post.id as number;
    }

    async delete(postId: number): Promise<void> {
        await this.request.delete(
            `${this.baseURL}/wp-json/wp/v2/posts/${postId}?force=true`
        ).catch(() => {
            // Ignore cleanup errors — test data may already be gone
        });
    }
}
```

---

## Navigation Helpers

```typescript
// fixtures/helpers/navigation.ts
import type { Page } from '@playwright/test';

export async function goToAdminPage(page: Page, slug: string): Promise<void> {
    await page.goto(
        process.env.WP_BASE_URL + `/wp-admin/admin.php?page=${slug}`
    );
    await page.waitForLoadState('networkidle');
}

export async function goToPluginSettings(page: Page, hash = ''): Promise<void> {
    await page.goto(
        process.env.WP_BASE_URL + `/wp-admin/admin.php?page={plugin-settings-slug}${hash}`
    );
    await page.waitForLoadState('networkidle');
}
```

---

## Wait Helpers

```typescript
// fixtures/helpers/wait.ts
import type { Page, Response } from '@playwright/test';

// Wait for an API call to complete after an action
export async function waitForApiSuccess(
    page: Page,
    urlFragment: string
): Promise<Response> {
    return page.waitForResponse(
        r => r.url().includes(urlFragment) && r.status() === 200,
        { timeout: 10_000 }
    );
}

// Wait for a settings save to complete
export async function waitForSettingsSaved(page: Page): Promise<void> {
    await waitForApiSuccess(page, '/wp-json/');
    await page.locator('[data-testid="settings-saved-notice"]').waitFor({ state: 'visible' });
}
```

---

## Core Spec Template

```typescript
// specs/{feature}.spec.ts
import { test, expect } from '@playwright/test';
import { AUTH_FILE } from '../fixtures/auth.setup';
import { PostFactory } from '../fixtures/factories/post.factory';
import { goToPluginSettings, waitForApiSuccess } from '../fixtures/helpers';

test.use({ storageState: AUTH_FILE });

test.describe('{Feature Name}', () => {

    let postFactory: PostFactory;
    let testPostId: number;

    test.beforeAll(async ({ request }) => {
        postFactory = new PostFactory(request, process.env.WP_BASE_URL!);
        testPostId = await postFactory.create({ title: 'QA Test — {Feature}' });
    });

    test.afterAll(async () => {
        await postFactory.delete(testPostId);
    });

    test('should {happy path action} when {condition}', async ({ page }) => {
        // Arrange
        await goToPluginSettings(page, '#/{feature-route}');

        // Act
        await page.locator('[data-testid="{action-button}"]').click();
        await waitForApiSuccess(page, '/{namespace}/v1/{endpoint}');

        // Assert
        await expect(page.locator('[data-testid="{result-element}"]')).toBeVisible();
    });

    test('should show error when {error condition}', async ({ page }) => {
        // Arrange — simulate error state
        await page.route('**/wp-json/{namespace}/v1/{endpoint}', route =>
            route.fulfill({ status: 500, body: JSON.stringify({ message: 'Server error' }) })
        );

        await goToPluginSettings(page, '#/{feature-route}');

        // Act
        await page.locator('[data-testid="{action-button}"]').click();

        // Assert
        await expect(page.locator('[data-testid="error-notice"]')).toBeVisible();
    });

    test('should persist {setting} after page reload', async ({ page }) => {
        // Arrange
        await goToPluginSettings(page, '#/{feature-route}');

        // Act
        await page.locator('[data-testid="{input-field}"]').fill('test value');
        await page.locator('[data-testid="save-btn"]').click();
        await waitForApiSuccess(page, '/{namespace}/v1/settings');

        // Reload
        await page.reload();
        await page.waitForLoadState('networkidle');

        // Assert — value persisted
        await expect(page.locator('[data-testid="{input-field}"]')).toHaveValue('test value');
    });
});
```

---

## playwright.config.ts

```typescript
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
dotenv.config();

export default defineConfig({
    testDir: './tests/e2e/specs',
    timeout: 60_000,
    expect: { timeout: 10_000 },
    fullyParallel: false,       // WP admin state is shared — run serially
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: [
        ['html'],
        ['list'],
    ],
    use: {
        baseURL: process.env.WP_BASE_URL,
        headless: true,
        viewport: { width: 1280, height: 720 },
        screenshot: 'only-on-failure',
        trace: process.env.CI ? 'retain-on-failure' : 'off',
        video: 'off',
    },
    projects: [
        {
            name: 'setup',
            testMatch: /auth\.setup\.ts/,
        },
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
            dependencies: ['setup'],
        },
    ],
});
```

---

## .env.example

```
# Copy to .env and fill in values — NEVER commit .env
WP_BASE_URL=http://your-plugin.local
WP_ADMIN_USER=admin
WP_ADMIN_PASS=your-password
```

---

## Selector Discipline

Read `references/selector-guide.md` for full rules.

**Summary:**
- Use `data-testid` for every interactive element — never CSS class, never XPath with indices
- Use `waitForResponse` after every action that triggers an API call — never `waitForTimeout`
- Use `waitForLoadState('networkidle')` after `page.goto()` on React/SPA pages

---

## What to Generate Per Feature

For each feature in `feature-map.json` with `"layer"` including `"e2e"`:

| Priority | Tests to generate |
|----------|------------------|
| `critical` | Full flow: setup data → action → verify → cleanup + error states + persistence test |
| `high` | Happy path + one error state |
| `medium` | Happy path only |
| `low` | Skip E2E, cover with Jest only |

---

## Rules

- All spec files in TypeScript (`.ts`) — no `.js` spec files
- Auth setup in `fixtures/auth.setup.ts` — never repeat login in specs
- Test data via factories — never hardcode IDs
- Cleanup in `afterAll` with `.catch(() => {})` — never leave orphaned data
- `waitForResponse` after actions — never `waitForTimeout`
- `data-testid` selectors — if missing from plugin source, add a note to add them
- Tests must pass on clean WP install with only required plugins active
