# QA Performance — Lighthouse CI + Core Web Vitals Test Generator

Generates performance regression tests. Catches page speed regressions before they reach production.

---

## Why Performance Testing in QA

Senior QA engineers test performance because:
- Dark mode plugins inject CSS/JS on every page — bad implementation tanks LCP
- WordPress.org plugin reviews penalize plugins that slow sites
- Core Web Vitals affect Google rankings — a plugin that breaks CWV is a liability
- Performance must be tested like any other feature — not assumed

---

## Dependencies

Add to `package.json`:
```json
{
  "devDependencies": {
    "@lhci/cli": "^0.13.0"
  }
}
```

---

## File Structure

```
tests/performance/
├── lighthouserc.js         ← Lighthouse CI config
└── performance.spec.ts     ← Playwright-based perf assertions
```

---

## Lighthouse CI Config

```javascript
// tests/performance/lighthouserc.js
module.exports = {
    ci: {
        collect: {
            url: [
                process.env.WP_BASE_URL,
                `${process.env.WP_BASE_URL}/?p=1`,        // single post
                `${process.env.WP_BASE_URL}/?page_id=2`,  // sample page
            ],
            numberOfRuns: 3, // median of 3 runs = more stable score
            settings: {
                chromeFlags: '--no-sandbox --headless',
                // Simulate mobile 3G for realistic conditions
                throttlingMethod: 'simulate',
                throttling: {
                    rttMs: 40,
                    throughputKbps: 10240,
                    cpuSlowdownMultiplier: 1,
                },
            },
        },
        assert: {
            preset: 'lighthouse:no-pwa',
            assertions: {
                // Core Web Vitals — FAIL CI if these slip
                'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
                'first-contentful-paint': ['error', { maxNumericValue: 1800 }],
                'total-blocking-time': ['error', { maxNumericValue: 300 }],
                'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
                'interactive': ['error', { maxNumericValue: 3800 }],

                // Performance score gate
                'categories:performance': ['warn', { minScore: 0.85 }],

                // Plugin-specific checks
                'render-blocking-resources': ['warn', { maxLength: 2 }],
                'unused-javascript': ['warn', { maxNumericValue: 50000 }], // 50KB unused JS max
                'unused-css-rules': ['warn', { maxNumericValue: 20000 }],  // 20KB unused CSS max

                // Accessibility score (bonus from Lighthouse)
                'categories:accessibility': ['warn', { minScore: 0.90 }],
            },
        },
        upload: {
            target: 'temporary-public-storage', // or configure LHCI server
        },
    },
};
```

---

## Playwright Performance Spec

```typescript
// tests/performance/performance.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Performance Regression', () => {

    test('frontend page loads within performance budget', async ({ page }) => {
        // Measure navigation timing
        const navigationStart = Date.now();

        await page.goto(process.env.WP_BASE_URL!);
        await page.waitForLoadState('networkidle');

        const loadTime = Date.now() - navigationStart;

        // Hard budget: 3 seconds on fast connection
        expect(loadTime, `Page took ${loadTime}ms — budget is 3000ms`).toBeLessThan(3000);
    });

    test('dark mode toggle causes no layout shift', async ({ page }) => {
        await page.goto(process.env.WP_BASE_URL!);
        await page.waitForLoadState('networkidle');

        // Measure CLS before and after toggle
        const clsBefore = await page.evaluate(() => {
            return new Promise<number>(resolve => {
                let cls = 0;
                new PerformanceObserver(list => {
                    for (const entry of list.getEntries()) {
                        if (!(entry as any).hadRecentInput) {
                            cls += (entry as any).value;
                        }
                    }
                    resolve(cls);
                }).observe({ type: 'layout-shift', buffered: true });
                setTimeout(() => resolve(cls), 500);
            });
        });

        // Toggle dark mode
        await page.locator('[data-testid="dark-mode-toggle"]').click();
        await page.waitForTimeout(500); // wait for transition

        const clsAfter = await page.evaluate(() => {
            return new Promise<number>(resolve => {
                let cls = 0;
                new PerformanceObserver(list => {
                    for (const entry of list.getEntries()) {
                        if (!(entry as any).hadRecentInput) {
                            cls += (entry as any).value;
                        }
                    }
                    resolve(cls);
                }).observe({ type: 'layout-shift', buffered: true });
                setTimeout(() => resolve(cls), 500);
            });
        });

        // Dark mode toggle should not cause layout shift > 0.1
        expect(clsAfter - clsBefore, 'Dark mode toggle causes layout shift').toBeLessThan(0.1);
    });

    test('plugin does not inject excessive JavaScript', async ({ page }) => {
        const jsRequests: number[] = [];

        page.on('response', response => {
            const url = response.url();
            const headers = response.headers();
            const contentType = headers['content-type'] || '';
            if (contentType.includes('javascript') && url.includes('wp-dark-mode')) {
                jsRequests.push(parseInt(headers['content-length'] || '0', 10));
            }
        });

        await page.goto(process.env.WP_BASE_URL!);
        await page.waitForLoadState('networkidle');

        const totalPluginJS = jsRequests.reduce((sum, size) => sum + size, 0);

        // Plugin JS should be under 100KB uncompressed
        expect(
            totalPluginJS,
            `Plugin injects ${(totalPluginJS / 1024).toFixed(1)}KB of JS — budget is 100KB`
        ).toBeLessThan(100_000);
    });

    test('plugin CSS does not block rendering', async ({ page }) => {
        const cssRequests: { url: string; size: number }[] = [];

        page.on('response', response => {
            const url = response.url();
            const headers = response.headers();
            const contentType = headers['content-type'] || '';
            if (contentType.includes('css') && url.includes('wp-dark-mode')) {
                cssRequests.push({
                    url,
                    size: parseInt(headers['content-length'] || '0', 10),
                });
            }
        });

        await page.goto(process.env.WP_BASE_URL!);
        await page.waitForLoadState('networkidle');

        const totalCSS = cssRequests.reduce((sum, r) => sum + r.size, 0);

        // Plugin CSS should be under 50KB
        expect(
            totalCSS,
            `Plugin CSS: ${(totalCSS / 1024).toFixed(1)}KB — budget is 50KB`
        ).toBeLessThan(50_000);
    });
});
```

---

## CI Integration

Add to `.github/workflows/qa.yml`:

```yaml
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
```

---

## Performance Budget Reference

| Metric | Target | Fail threshold |
|--------|--------|---------------|
| LCP (Largest Contentful Paint) | < 2.5s | > 4.0s |
| FCP (First Contentful Paint) | < 1.8s | > 3.0s |
| TBT (Total Blocking Time) | < 200ms | > 600ms |
| CLS (Cumulative Layout Shift) | < 0.1 | > 0.25 |
| TTI (Time to Interactive) | < 3.8s | > 7.3s |
| Plugin JS payload | < 100KB | > 200KB |
| Plugin CSS payload | < 50KB | > 100KB |

---

## Rules

- Run 3 Lighthouse passes, use median — single run score fluctuates ±5 points
- Test with throttling (`cpuSlowdownMultiplier: 1`) — not on bare metal speed
- `error` threshold for Core Web Vitals — these MUST pass
- `warn` threshold for scores — these should pass, but don't block CI
- Test the frontend page (not wp-admin) — that's what users load
- Always test with plugin active AND dark mode disabled — baseline performance
