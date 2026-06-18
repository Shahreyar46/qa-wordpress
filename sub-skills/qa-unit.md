# QA Unit — PHPUnit + WPUnit Generator

Reads `QA Docs/feature-map.json` and generates PHPUnit (pure PHP) and WPUnit (WordPress integration) test files at senior QA engineer quality.

---

## When to Use Each Layer

**PHPUnit (unit/)** — WordPress NOT loaded:
- Pure PHP class methods with no WP dependencies
- Helper functions, utilities, formatters, validators
- Data transformation logic
- Algorithm / computation logic
- Can mock any dependency with PHPUnit mocks

**WPUnit (integration/)** — WordPress + optional WooCommerce loaded:
- Any code using `$wpdb`, `get_option`, `update_option`
- WooCommerce operations (`wc_get_order`, `wc_create_order`)
- Hook registrations and callbacks
- Custom database table operations (insert, query, delete)
- Background process task handlers
- Uses real WP test database — no mocks for WP core

---

## File Naming

```
tests/unit/
├── bootstrap.php
├── {ClassName}Test.php              ← one file per class

tests/integration/
├── bootstrap.php
└── {FeatureName}IntegrationTest.php ← one file per feature
```

---

## PHPUnit Test Template

```php
<?php

declare(strict_types=1);

namespace {NS}\Tests\Unit;

use PHPUnit\Framework\TestCase;
use PHPUnit\Framework\MockObject\MockObject;
use {NS}\{ClassName};

/**
 * @covers \{NS}\{ClassName}
 */
class {ClassName}Test extends TestCase {

    private {ClassName} $sut;

    protected function setUp(): void {
        parent::setUp();
        $this->sut = new {ClassName}();
    }

    // ─── Happy path ──────────────────────────────────────────

    /** @test */
    public function it_{does_something}_when_{valid_condition}(): void {
        // Arrange
        $input = 'valid-value';
        $expected = 'expected-result';

        // Act
        $result = $this->sut->method_name($input);

        // Assert
        $this->assertSame($expected, $result);
    }

    // ─── Error path ──────────────────────────────────────────

    /** @test */
    public function it_throws_exception_when_{invalid_condition}(): void {
        // Arrange
        $invalid_input = null;

        // Assert
        $this->expectException(\InvalidArgumentException::class);
        $this->expectExceptionMessage('Expected message fragment');

        // Act
        $this->sut->method_name($invalid_input);
    }

    // ─── Edge cases ──────────────────────────────────────────

    /** @test */
    public function it_returns_empty_array_when_input_is_empty(): void {
        // Arrange
        $input = [];

        // Act
        $result = $this->sut->process($input);

        // Assert
        $this->assertIsArray($result);
        $this->assertEmpty($result);
    }

    // ─── With dependencies mocked ────────────────────────────

    /** @test */
    public function it_{does_something}_when_dependency_returns_{value}(): void {
        // Arrange
        /** @var DependencyInterface&MockObject $dep */
        $dep = $this->createMock(DependencyInterface::class);
        $dep->expects($this->once())
            ->method('fetch')
            ->willReturn(['id' => 1, 'status' => 'active']);

        $sut = new {ClassName}($dep);

        // Act
        $result = $sut->method_name();

        // Assert
        $this->assertTrue($result->isActive());
    }
}
```

---

## WPUnit Test Template

```php
<?php

declare(strict_types=1);

namespace {NS}\Tests\Integration;

/**
 * @covers \{NS}\{ClassName}
 * @group integration
 */
class {FeatureName}IntegrationTest extends \WP_UnitTestCase {

    private \{NS}\{ClassName} $sut;

    public function setUp(): void {
        parent::setUp();
        $this->sut = new \{NS}\{ClassName}();
    }

    public function tearDown(): void {
        // Clean up any options or posts created during test
        delete_option('{plugin_option_key}');
        parent::tearDown();
    }

    // ─── Database operations ─────────────────────────────────

    public function test_{feature}_saves_value_to_database_correctly(): void {
        // Arrange
        $expected = 'test-value';

        // Act
        $this->sut->save_setting('test-value');

        // Assert
        $stored = get_option('{plugin_option_key}');
        $this->assertSame($expected, $stored);
    }

    // ─── Hook registrations ──────────────────────────────────

    public function test_{feature}_registers_required_hooks(): void {
        // Act — hooks registered on plugin init
        do_action('init');

        // Assert
        $this->assertGreaterThan(
            0,
            has_action('{expected_hook}', [get_class($this->sut), '{method}']),
            'Hook {expected_hook} not registered'
        );
    }

    // ─── WP_Query integration ─────────────────────────────────

    public function test_{feature}_modifies_query_correctly(): void {
        // Arrange — create test posts
        $post_ids = $this->factory->post->create_many(3, [
            'post_status' => 'publish',
            'post_type' => 'post',
        ]);

        // Act
        $query = new \WP_Query(['post_type' => 'post', 'posts_per_page' => 10]);

        // Assert
        $this->assertCount(3, $query->posts);
        wp_reset_postdata();
    }

    // ─── Nonce + capability checks ────────────────────────────

    public function test_{feature}_respects_capability_check(): void {
        // Arrange — create subscriber (no admin cap)
        $subscriber = $this->factory->user->create(['role' => 'subscriber']);
        wp_set_current_user($subscriber);

        // Act
        $result = $this->sut->admin_only_method();

        // Assert
        $this->assertFalse($result, 'Subscriber should not be able to perform admin action');

        wp_set_current_user(0); // Reset
    }
}
```

---

## Bootstrap Files

`tests/unit/bootstrap.php`:
```php
<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/vendor/autoload.php';
```

`tests/integration/bootstrap.php`:
```php
<?php
declare(strict_types=1);

$_tests_dir = getenv('WP_TESTS_DIR') ?: '/tmp/wordpress-tests-lib';

if (!file_exists($_tests_dir . '/includes/functions.php')) {
    throw new \RuntimeException(
        "WP test suite not found at {$_tests_dir}. Run bin/install-wp-tests.sh first."
    );
}

require_once $_tests_dir . '/includes/functions.php';

function _manually_load_plugin(): void {
    $plugin_file = dirname(__DIR__, 3) . '/{plugin-slug}/{plugin-slug}.php';
    if (!file_exists($plugin_file)) {
        throw new \RuntimeException("Plugin file not found: {$plugin_file}");
    }
    require $plugin_file;
}
tests_add_filter('muplugins_loaded', '_manually_load_plugin');

require $_tests_dir . '/includes/bootstrap.php';
require dirname(__DIR__, 3) . '/{plugin-slug}/vendor/autoload.php';
```

---

## phpunit.xml

```xml
<?xml version="1.0"?>
<phpunit
    bootstrap="tests/unit/bootstrap.php"
    colors="true"
    verbose="true"
    beStrictAboutTestsThatDoNotTestAnything="true"
    beStrictAboutOutputDuringTests="true"
>
    <testsuites>
        <testsuite name="Unit">
            <directory>tests/unit</directory>
        </testsuite>
        <testsuite name="Integration">
            <directory>tests/integration</directory>
            <directory>tests/api</directory>
        </testsuite>
        <testsuite name="Regression">
            <directory>tests/regression</directory>
        </testsuite>
    </testsuites>

    <coverage>
        <include>
            <directory suffix=".php">../../{plugin-slug}/includes</directory>
        </include>
        <report>
            <clover outputFile="coverage.xml"/>
            <html outputDirectory="coverage-report"/>
        </report>
    </coverage>
</phpunit>
```

---

## What to Generate Per Feature

For each feature in `feature-map.json` where `"layer"` includes `"unit"` or `"integration"`:

**Unit tests per PHP class:**
1. One test method per public method
2. Happy path — valid input, expected output
3. Error path — invalid input, expected exception or false return
4. Edge cases — empty array, null, zero, max values
5. Mocks for all external dependencies (never hit DB in unit layer)

**Integration tests per feature:**
1. Test the complete feature flow with real WP database
2. Verify database reads/writes work correctly
3. Verify hooks fire at correct times
4. Verify capability/nonce checks block unauthorized users
5. Verify `setUp()`/`tearDown()` fully isolates each test

---

## Rules

- `declare(strict_types=1)` at top of every test file
- Method names describe exactly what is tested: `test_archive_order_returns_false_when_order_not_found`
- No test depends on another — each is fully isolated
- Mock `$wpdb` in unit tests — never hit real DB at unit layer
- WPUnit tests use WP factory: `$this->factory->post->create()`
- Always clean up in `tearDown()` — delete_option, wp_delete_post, etc.
- Failure message on every assertion: `$this->assertTrue($result, 'Message explaining WHY this should be true')`
- Group integration tests: `@group integration` — allows running separately
