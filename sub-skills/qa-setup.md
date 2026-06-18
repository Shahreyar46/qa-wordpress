# QA Setup — Environment Installer

Installs and verifies everything needed to run all test layers. Runs before any test generation or execution.

---

## Step 1 — Read Config

Read `QA Docs/qa-config.json`:
```json
{
  "plugin_slug": "archive-master",
  "plugin_path": "C:/path/to/plugins/archive-master",
  "pro_plugin_path": "C:/path/to/plugins/archive-master-pro",
  "wp_url": "http://archivemaster.local",
  "wp_admin_user": "admin",
  "wp_admin_pass": "password",
  "qa_repo_path": "C:/Users/Shimul/archivemaster-qa",
  "required_plugins": ["woocommerce", "archive-master"],
  "php_binary": "php",
  "wp_cli_path": "wp"
}
```

---

## Step 2 — Check WP-CLI

```bash
wp --version
```

If missing:
```bash
# Windows
curl -O https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar
php wp-cli.phar --info
```

---

## Step 3 — Activate Required Plugins

For each plugin in `required_plugins`:
```bash
wp plugin activate {plugin-slug} --path={wp_path} --allow-root
wp plugin is-active {plugin-slug} --path={wp_path} --allow-root
```

If plugin not installed:
```bash
wp plugin install {plugin-slug} --activate --path={wp_path} --allow-root
```

For local plugins (not on WP.org — like archive-master-pro):
```bash
wp plugin activate {plugin-slug} --path={wp_path} --allow-root
```

---

## Step 4 — Install WP Test Suite

Generate `bin/install-wp-tests.sh` and run it:

```bash
#!/usr/bin/env bash
DB_NAME=$1
DB_USER=$2
DB_PASS=$3
DB_HOST=${4-localhost}
WP_VERSION=${5-latest}

WP_TESTS_DIR=${WP_TESTS_DIR-/tmp/wordpress-tests-lib}
WP_CORE_DIR=${WP_CORE_DIR-/tmp/wordpress}

download() {
    [ `which curl` ] && curl -s "$1" > "$2";
    [ `which wget` ] && wget -nv -O "$2" "$1"
}

install_wp() {
    mkdir -p $WP_CORE_DIR
    download https://wordpress.org/wordpress-$WP_VERSION.tar.gz /tmp/wordpress.tar.gz
    tar --strip-components=1 -zxmf /tmp/wordpress.tar.gz -C $WP_CORE_DIR
}

install_test_suite() {
    mkdir -p $WP_TESTS_DIR
    download https://raw.githubusercontent.com/wp-cli/scaffold-command/main/templates/wp-tests-config.php $WP_TESTS_DIR/wp-tests-config.php
    sed -i "s/youremptytestdbnamehere/$DB_NAME/" $WP_TESTS_DIR/wp-tests-config.php
    sed -i "s/yourusernamehere/$DB_USER/" $WP_TESTS_DIR/wp-tests-config.php
    sed -i "s/yourpasswordhere/$DB_PASS/" $WP_TESTS_DIR/wp-tests-config.php
    sed -i "s|localhost|$DB_HOST|" $WP_TESTS_DIR/wp-tests-config.php
    sed -i "s|/tmp/wordpress|$WP_CORE_DIR|" $WP_TESTS_DIR/wp-tests-config.php
    svn co --quiet https://develop.svn.wordpress.org/tags/$WP_VERSION/tests/phpunit/includes/ $WP_TESTS_DIR/includes
    svn co --quiet https://develop.svn.wordpress.org/tags/$WP_VERSION/tests/phpunit/data/ $WP_TESTS_DIR/data
}

install_wp
install_test_suite
```

Run:
```bash
bash bin/install-wp-tests.sh wordpress_test root root localhost latest
```

---

## Step 5 — Composer Install

```bash
cd {plugin_path}
composer install --no-interaction
```

Add to `composer.json` if missing:
```json
{
  "require-dev": {
    "phpunit/phpunit": "^9.0",
    "wp-phpunit/wp-phpunit": "^6.0",
    "yoast/wp-test-utils": "^1.0",
    "infection/infection": "^0.27"
  },
  "scripts": {
    "test": "phpunit",
    "test:unit": "phpunit --testsuite Unit",
    "test:integration": "phpunit --testsuite Integration",
    "test:api": "phpunit --testsuite API",
    "test:regression": "phpunit --testsuite Regression",
    "mutation": "infection --threads=4 --git-diff-filter=AM"
  }
}
```

---

## Step 6 — NPM Install

```bash
cd {qa_repo_path}/{plugin_slug}
npm install --save-dev \
  @playwright/test \
  jest \
  jest-environment-jsdom \
  @testing-library/react \
  @testing-library/user-event \
  @testing-library/jest-dom \
  @axe-core/playwright \
  @lhci/cli \
  babel-jest \
  @babel/preset-react \
  @babel/preset-env \
  @babel/preset-typescript \
  typescript \
  dotenv
```

Write `{plugin_slug}/.nvmrc`:
```
20
```

Write `{plugin_slug}/package.json` scripts section:
```json
{
  "scripts": {
    "test:jest": "jest --coverage",
    "test:e2e": "playwright test tests/e2e/specs/",
    "test:visual": "playwright test tests/e2e/visual/",
    "test:a11y": "playwright test tests/e2e/accessibility/",
    "test:perf": "lhci autorun --config=tests/performance/lighthouserc.js",
    "snapshots:update": "playwright test tests/e2e/visual/ --update-snapshots"
  }
}
```

---

## Step 7 — Install Playwright Browsers

```bash
npx playwright install chromium
```

---

## Step 8 — Create .env.example (NEVER write .env with real values)

Write `{qa_repo_path}/.env.example` (commit this; user copies to `.env` locally):
```
WP_BASE_URL=http://your-site.local
WP_ADMIN_USER=admin
WP_ADMIN_PASS=change_me
WP_ADMIN_EMAIL=admin@example.com
# Lighthouse CI — optional, enables PR status checks
LHCI_GITHUB_APP_TOKEN=
```

Add `.env` to `.gitignore`. Never write real credentials to any committed file.

---

## Step 9 — Verify Site Reachable

```bash
wp core is-installed --path={wp_path} --allow-root
```

If fails: report "WordPress not reachable at {wp_url} — check local server is running."

---

## Step 10 — Create WooCommerce Test Order Helper

If WooCommerce in required_plugins, create `tests/helpers/class-wc-order-factory.php`:

```php
<?php
class WC_Order_Factory {
    public static function create_simple_order( $args = [] ) {
        $defaults = [
            'status'      => 'completed',
            'customer_id' => 1,
            'total'       => '99.99',
        ];
        $args = array_merge( $defaults, $args );

        $order = wc_create_order();
        $order->set_status( $args['status'] );
        $order->set_customer_id( $args['customer_id'] );

        // Add a product
        $product = WC_Helper_Product::create_simple_product();
        $order->add_product( $product, 1 );
        $order->calculate_totals();
        $order->save();

        return $order;
    }

    public static function cleanup_order( $order_id ) {
        $order = wc_get_order( $order_id );
        if ( $order ) {
            $order->delete( true );
        }
    }
}
```

---

## Step 10b — Create Playwright Snapshot Directory

```bash
mkdir -p tests/e2e/visual/__snapshots__
```

Add to `.gitignore` (snapshots are committed, test artifacts are not):
```
test-results/
playwright-report/
.lighthouseci/
QA Docs/mutation-results/
node_modules/
vendor/
coverage/
coverage-report/
.env
```

Visual snapshot baselines (`__snapshots__/*.png`) MUST be committed to git — they are the regression baseline.

---

## Success Criteria

Report green checkmark for each:
- [ ] WP-CLI available
- [ ] All required plugins active
- [ ] WP test suite installed at `/tmp/wordpress-tests-lib`
- [ ] Composer dependencies installed (`phpunit`, `wp-phpunit`, `infection`)
- [ ] NPM packages installed (`@playwright/test`, `jest`, `@axe-core/playwright`, `@lhci/cli`)
- [ ] Playwright chromium installed
- [ ] `.nvmrc` created with Node version
- [ ] `.env.example` committed; `.env` created locally (not committed)
- [ ] WordPress site reachable
- [ ] `__snapshots__/` directory exists for visual baselines
