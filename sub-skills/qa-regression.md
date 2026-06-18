# QA Regression — Smoke Test Suite Generator

Generates a fast regression smoke suite that runs on every PR/push. Covers the most critical paths only — designed to catch regressions in under 2 minutes.

---

## When to Use

- After every deploy to catch broken functionality early
- As the required CI gate on every PR
- When you need confidence that core features still work before running the full suite

---

## Philosophy

Regression tests are NOT comprehensive — they are smoke tests. They ask: "Is the plugin basically working?" For deep coverage, use the full PHPUnit/WPUnit/E2E suites. For fast CI feedback, use regression.

Each regression test should:
- Run in under 10 seconds
- Cover exactly ONE critical path
- Have zero external dependencies (no real browser needed)
- Be runnable with `phpunit --testsuite Regression`

---

## What to Cover

From `QA Docs/feature-map.json`, pick features marked `"test_priority": "critical"` and write one smoke test per feature:

- Can the plugin activate without errors?
- Can the core feature execute its primary action?
- Does the main REST endpoint respond?
- Are required options readable?
- Do required hooks fire?

---

## File Structure

```
tests/regression/
├── bootstrap.php          ← same as integration bootstrap
└── {Plugin}SmokeTest.php  ← one file, all smoke tests
```

---

## Template

```php
<?php
namespace {NS}\Tests\Regression;

/**
 * Smoke tests — run on every PR.
 * Fast, critical-path only. Full coverage in unit/integration/api suites.
 */
class {Plugin}SmokeTest extends \WP_UnitTestCase {

    private \WP_REST_Server $server;

    public function setUp(): void {
        parent::setUp();
        global $wp_rest_server;
        $this->server = $wp_rest_server = new \WP_REST_Server();
        do_action('rest_api_init');
    }

    public function tearDown(): void {
        global $wp_rest_server;
        $wp_rest_server = null;
        parent::tearDown();
    }

    // ── Plugin activation ────────────────────────────────────

    public function test_plugin_activates_without_fatal_error(): void {
        $this->assertTrue(
            is_plugin_active('{plugin-slug}/{plugin-slug}.php'),
            'Plugin is not active — activation may have thrown a fatal error'
        );
    }

    // ── Core options readable ─────────────────────────────────

    public function test_required_options_exist_after_activation(): void {
        $option = get_option('{plugin_option_key}');
        $this->assertNotFalse(
            $option,
            'Required option {plugin_option_key} missing — defaults may not be registered'
        );
    }

    // ── Core feature executes ─────────────────────────────────

    public function test_{core_feature}_executes_without_exception(): void {
        // Arrange
        $post_id = $this->factory->post->create(['post_type' => 'post']);

        // Act + Assert (no exception thrown)
        try {
            $result = {CoreClass}::get_instance()->{core_method}($post_id);
            $this->assertNotNull($result, '{core_method} returned null — check logic');
        } catch (\Exception $e) {
            $this->fail('Exception thrown during {core_method}: ' . $e->getMessage());
        }
    }

    // ── REST endpoint responds ────────────────────────────────

    public function test_main_rest_endpoint_returns_200_for_admin(): void {
        $admin = $this->factory->user->create_and_get(['role' => 'administrator']);
        wp_set_current_user($admin->ID);

        $request  = new \WP_REST_Request('GET', '/{namespace}/v1/{route}');
        $response = $this->server->dispatch($request);

        $this->assertContains(
            $response->get_status(),
            [200, 201],
            'Main REST endpoint not responding — check route registration'
        );
    }

    // ── Required hook fires ───────────────────────────────────

    public function test_required_action_hook_is_registered(): void {
        $this->assertGreaterThan(
            0,
            has_action('{required_hook}'),
            'Hook {required_hook} not registered — plugin may not be loaded correctly'
        );
    }
}
```

---

## phpunit.xml testsuite entry

Add to existing `phpunit.xml`:

```xml
<testsuite name="Regression">
    <directory>tests/regression</directory>
</testsuite>
```

---

## Rules

- Max 8-10 tests per smoke suite — if more needed, add to integration suite instead
- No browser, no Playwright, no external HTTP calls
- Each test has exactly one assertion (assertion clarity > coverage density)
- Failure message must tell you WHAT broke and WHERE to look
- Run with `phpunit --testsuite Regression` — should complete in under 30 seconds
