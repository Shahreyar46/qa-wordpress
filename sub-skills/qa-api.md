# QA API — REST Endpoint Test Generator

Reads `QA Docs/feature-map.json` and generates WP REST API test files using WP_UnitTestCase + WP_REST_Server.

---

## File Naming

```
tests/api/
├── bootstrap.php               ← same as integration bootstrap
├── {FeatureName}RestTest.php   ← one file per feature group
```

---

## Test Template

```php
<?php
namespace ARCHM\Tests\Api;

class {Feature}RestTest extends \WP_UnitTestCase {

    private \WP_REST_Server $server;
    private \WP_User $admin;

    public function setUp(): void {
        parent::setUp();
        global $wp_rest_server;
        $this->server = $wp_rest_server = new \WP_REST_Server();
        do_action('rest_api_init');

        $this->admin = $this->factory->user->create_and_get([
            'role' => 'administrator',
        ]);
    }

    public function tearDown(): void {
        global $wp_rest_server;
        $wp_rest_server = null;
        parent::tearDown();
    }

    // ── Happy path ──────────────────────────────────────────

    public function test_{route}_returns_200_for_authenticated_admin(): void {
        wp_set_current_user($this->admin->ID);

        $request = new \WP_REST_Request('POST', '/archm/v1/{route}');
        $request->set_param('order_id', 123);

        $response = $this->server->dispatch($request);

        $this->assertEquals(200, $response->get_status());
        $data = $response->get_data();
        $this->assertTrue($data['success']);
    }

    // ── Auth checks ─────────────────────────────────────────

    public function test_{route}_returns_401_for_unauthenticated(): void {
        wp_set_current_user(0);

        $request = new \WP_REST_Request('POST', '/archm/v1/{route}');
        $response = $this->server->dispatch($request);

        $this->assertEquals(401, $response->get_status());
    }

    public function test_{route}_returns_403_for_subscriber(): void {
        $subscriber = $this->factory->user->create_and_get(['role' => 'subscriber']);
        wp_set_current_user($subscriber->ID);

        $request = new \WP_REST_Request('POST', '/archm/v1/{route}');
        $response = $this->server->dispatch($request);

        $this->assertEquals(403, $response->get_status());
    }

    // ── Validation ──────────────────────────────────────────

    public function test_{route}_returns_400_for_missing_required_param(): void {
        wp_set_current_user($this->admin->ID);

        $request = new \WP_REST_Request('POST', '/archm/v1/{route}');
        // intentionally omit required param

        $response = $this->server->dispatch($request);

        $this->assertEquals(400, $response->get_status());
    }
}
```

---

## What to Generate Per Endpoint

For every endpoint in `feature-map.json` `rest_endpoints` array, generate:

1. **200 happy path** — valid params, authenticated admin
2. **401 unauthenticated** — `wp_set_current_user(0)`
3. **403 wrong role** — subscriber or editor
4. **400 invalid input** — missing required params, wrong types
5. **Response shape assertion** — verify required keys exist in response data

---

## Nonce Handling

WP REST tests via `WP_REST_Server::dispatch()` bypass nonce checks — this is correct for unit-level API tests. E2E tests (Playwright) test nonces in the real browser.

---

## Rules

- Always call `do_action('rest_api_init')` in `setUp()` to register routes
- Always reset server in `tearDown()` — set `$wp_rest_server = null`
- Always set current user explicitly — never assume logged in state
- Test response `get_status()` AND `get_data()` shape — status alone is not enough
- Group tests by feature/route file — don't put all 30 endpoints in one file
