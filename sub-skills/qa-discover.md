# QA Discover — Feature Map Builder

Scans WordPress plugin codebase and produces `QA Docs/feature-map.json` — the single source of truth for all test generation.

---

## What to Scan

For each plugin directory provided:

### PHP Layer
- All files in `includes/` — extract class names, public/protected methods, hook registrations
- `register_rest_route()` calls — extract namespace, route, method, callback, permission_callback
- `add_menu_page()` / `add_submenu_page()` calls — extract page slugs
- `add_action()` / `add_filter()` calls — extract hook names and callbacks
- `get_option()` / `update_option()` calls — extract all option keys used
- `add_action('admin_notices')` — extract notice conditions

### JS Layer
- `src/` or `build/` — list React components, admin pages
- REST API calls in JS (`fetch`, `apiFetch`, `axios`) — extract endpoints called from frontend

### Config
- `composer.json` — PHP version, dependencies
- `package.json` — JS dependencies, test scripts if any

---

## Output Format

Write to `QA Docs/feature-map.json`:

```json
{
  "generated_at": "2026-05-19T00:00:00Z",
  "plugins": {
    "archive-master": {
      "version": "1.12.4",
      "php_min": "7.4",
      "features": [
        {
          "id": "archive-orders",
          "name": "Archive Orders",
          "description": "Archive WooCommerce orders to local/remote storage",
          "layer": ["unit", "integration", "api", "e2e"],
          "php_classes": ["BackgroundProcess", "WpDbMigration"],
          "rest_endpoints": [
            { "method": "POST", "route": "/archm/v1/archive-post", "auth": true }
          ],
          "options": ["archm_selected_database", "archm_archive_range"],
          "hooks": ["archm_order_archived", "archm_orders_bulk_archived"],
          "admin_pages": ["master-archives"],
          "test_priority": "critical"
        }
      ]
    },
    "archive-master-pro": {
      "version": "1.2.1",
      "features": []
    }
  }
}
```

### `test_priority` values
- `critical` — core archiving, data integrity, REST auth
- `high` — settings, search, export, analytics
- `medium` — UI interactions, notices, promo modals
- `low` — edge cases, error states

---

## Diff Mode (update run)

When called with a specific feature name:
1. Read existing `feature-map.json`
2. Scan only files related to that feature (class files, REST handlers)
3. Update only that feature's entry in the JSON
4. Add `"updated_at"` timestamp to the feature entry
5. Write back full `feature-map.json`

---

## Rules

- One feature = one logical user-facing capability (not one PHP class)
- A feature can span multiple classes, endpoints, and hooks
- Include both free and pro features in same file under separate plugin keys
- If a class serves multiple features, list it under each relevant feature
- Never delete existing feature entries — only add or update
