# QA Docker — Container Setup for E2E Automation

Generates Docker Compose config and startup scripts for running WordPress + Playwright in isolated containers. No external site needed — spins up fresh WP environment on each run.

---

## When to Use

Mode 3 (DOCKER + CI/CD) selected in Step 0. Generates all Docker config before test generation begins.

---

## Files to Generate

```
{plugin-slug}-qa/
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   ├── docker-compose.ci.yml
│   └── scripts/
│       ├── setup-wp.sh
│       └── wait-for-wp.sh
└── .env.example        ← Docker-specific env vars
```

---

## Dockerfile

```dockerfile
FROM mcr.microsoft.com/playwright:v1.40.0-jammy

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN npx playwright install chromium

CMD ["npx", "playwright", "test", "--reporter=html"]
```

Use the exact Playwright Docker image that matches the `@playwright/test` version in `package.json`. Check `package.json` for version before writing the FROM line.

---

## docker-compose.yml (local development)

```yaml
version: '3.8'

services:
  db:
    image: mysql:{MYSQL_VERSION}
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: wordpress_test
      MYSQL_USER: wp_user
      MYSQL_PASSWORD: wp_pass
    volumes:
      - db_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-uroot", "-proot"]
      interval: 10s
      timeout: 5s
      retries: 5

  wordpress:
    image: wordpress:php{PHP_VERSION}-apache
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "8080:80"
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_USER: wp_user
      WORDPRESS_DB_PASSWORD: wp_pass
      WORDPRESS_DB_NAME: wordpress_test
      WORDPRESS_DEBUG: 1
    volumes:
      # Mount plugin under test — live code changes reflected immediately
      - {PLUGIN_PATH}:/var/www/html/wp-content/plugins/{PLUGIN_SLUG}
      - wp_data:/var/www/html
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost/wp-login.php"]
      interval: 15s
      timeout: 5s
      retries: 10

  wp-setup:
    image: wordpress:cli-php{PHP_VERSION}
    depends_on:
      wordpress:
        condition: service_healthy
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_USER: wp_user
      WORDPRESS_DB_PASSWORD: wp_pass
      WORDPRESS_DB_NAME: wordpress_test
    volumes:
      - wp_data:/var/www/html
      - ./docker/scripts:/scripts
    entrypoint: ["/bin/bash", "/scripts/setup-wp.sh"]

  playwright:
    build:
      context: .
      dockerfile: docker/Dockerfile
    depends_on:
      wp-setup:
        condition: service_completed_successfully
    environment:
      WP_BASE_URL: http://wordpress
      WP_USERNAME: admin
      WP_PASSWORD: admin
      CI: ${CI:-false}
    volumes:
      - ./tests:/app/tests
      - ./pages:/app/pages
      - ./playwright-report:/app/playwright-report
      - ./artifacts:/app/artifacts

volumes:
  db_data:
  wp_data:
```

Replace `{MYSQL_VERSION}`, `{PHP_VERSION}`, `{PLUGIN_PATH}`, `{PLUGIN_SLUG}` from `qa-config.json`.

---

## docker-compose.ci.yml (GitHub Actions — no ports, no volumes persisted)

```yaml
version: '3.8'

services:
  db:
    image: mysql:{MYSQL_VERSION}
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: wordpress_test
      MYSQL_USER: wp_user
      MYSQL_PASSWORD: wp_pass
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-uroot", "-proot"]
      interval: 10s
      timeout: 5s
      retries: 5

  wordpress:
    image: wordpress:php{PHP_VERSION}-apache
    depends_on:
      db:
        condition: service_healthy
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_USER: wp_user
      WORDPRESS_DB_PASSWORD: wp_pass
      WORDPRESS_DB_NAME: wordpress_test
    volumes:
      - ./wp-content/plugins/{PLUGIN_SLUG}:/var/www/html/wp-content/plugins/{PLUGIN_SLUG}
      - wp_ci:/var/www/html
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost/wp-login.php"]
      interval: 15s
      timeout: 5s
      retries: 10

  wp-setup:
    image: wordpress:cli-php{PHP_VERSION}
    depends_on:
      wordpress:
        condition: service_healthy
    volumes:
      - wp_ci:/var/www/html
      - ./docker/scripts:/scripts
    entrypoint: ["/bin/bash", "/scripts/setup-wp.sh"]

  playwright:
    build:
      context: .
      dockerfile: docker/Dockerfile
    depends_on:
      wp-setup:
        condition: service_completed_successfully
    environment:
      WP_BASE_URL: http://wordpress
      WP_USERNAME: admin
      WP_PASSWORD: admin
      CI: "true"
    volumes:
      - ./playwright-report:/app/playwright-report
      - ./artifacts:/app/artifacts

volumes:
  wp_ci:
```

---

## docker/scripts/setup-wp.sh

```bash
#!/bin/bash
set -e

PLUGIN_SLUG="{PLUGIN_SLUG}"
WP_PATH="/var/www/html"

echo "Waiting for WordPress files..."
until [ -f "$WP_PATH/wp-config.php" ]; do
    sleep 2
done

echo "Waiting for DB connection..."
until wp db check --path="$WP_PATH" --allow-root 2>/dev/null; do
    sleep 3
done

# Install WordPress if not already installed
if ! wp core is-installed --path="$WP_PATH" --allow-root 2>/dev/null; then
    wp core install \
        --path="$WP_PATH" \
        --url="http://wordpress" \
        --title="QA Test Site" \
        --admin_user=admin \
        --admin_password=admin \
        --admin_email=qa@test.com \
        --skip-email \
        --allow-root
    echo "WordPress installed."
fi

# Activate the plugin under test
wp plugin activate "$PLUGIN_SLUG" --path="$WP_PATH" --allow-root
echo "Plugin $PLUGIN_SLUG activated."

# Install + activate required plugins from WP.org
# Uncomment and add slugs as needed:
# wp plugin install woocommerce --activate --path="$WP_PATH" --allow-root

# Set permalink structure (required for REST API)
wp rewrite structure '/%postname%/' --path="$WP_PATH" --allow-root
wp rewrite flush --path="$WP_PATH" --allow-root

echo "Setup complete. WordPress is ready at http://wordpress"
```

---

## .env.example for Docker mode

```
# Docker mode — used for local docker-compose runs only
# CI uses GitHub Actions secrets instead

# These match the values in docker-compose.yml
WP_BASE_URL=http://localhost:8080
WP_USERNAME=admin
WP_PASSWORD=admin

# Override if you change docker-compose.yml values
```

---

## Local Run Commands

Tell user to run:

```bash
# Build and start all containers, run tests, show output
docker compose up --build

# Run in detached mode then check results
docker compose up --build -d
docker compose logs -f playwright

# Clean up after run
docker compose down -v

# Rebuild only the playwright image (after test changes)
docker compose build playwright && docker compose up playwright
```

---

## Playwright Config for Docker Mode

The `WP_BASE_URL` inside Docker is `http://wordpress` (the service name). Outside Docker (local run without Compose) it's `http://localhost:8080`.

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
dotenv.config();

export default defineConfig({
    testDir: './tests/e2e/specs',
    timeout: 3 * 60 * 1000,
    expect: { timeout: 30_000 },
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: [
        ['html', { outputFolder: 'playwright-report' }],
        ['list'],
    ],
    use: {
        baseURL: process.env.WP_BASE_URL ?? 'http://localhost:8080',
        headless: true,
        viewport: { width: 1280, height: 720 },
        screenshot: 'only-on-failure',
        trace: process.env.CI ? 'retain-on-failure' : 'off',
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

## Rules

- Never expose real credentials in `docker-compose.yml` — use placeholder values (`admin`/`admin`) that are only valid inside the isolated test container
- The `wp-setup` service must use `service_completed_successfully` dependency — not `service_started` or `service_healthy`, which fire too early
- Always set permalink structure in `setup-wp.sh` — WP REST API requires it
- Always flush rewrite rules after activation — plugin REST routes won't register without it
- `docker compose down -v` removes volumes — use between test runs if you need a clean slate
- In CI, use `docker-compose.ci.yml` (no host port bindings, no persistent volumes)
- Wait for `wp core is-installed` inside `setup-wp.sh` before activating plugins — not a sleep loop
