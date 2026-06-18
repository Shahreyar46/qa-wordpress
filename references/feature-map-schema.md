# Feature Map Schema

Full schema for `QA Docs/feature-map.json`.

## Top Level

```json
{
  "generated_at": "ISO8601 timestamp",
  "schema_version": "1.0",
  "plugins": {
    "archive-master": { ...PluginEntry },
    "archive-master-pro": { ...PluginEntry }
  }
}
```

## PluginEntry

```json
{
  "version": "1.12.4",
  "path": "/absolute/path/to/plugin",
  "php_min": "7.4",
  "features": [ ...Feature ]
}
```

## Feature

```json
{
  "id": "kebab-case-unique-id",
  "name": "Human Readable Name",
  "description": "One sentence describing what this feature does for the user",
  "layer": ["unit", "integration", "api", "e2e", "jest"],
  "php_classes": ["ClassName", "AnotherClass"],
  "rest_endpoints": [ ...Endpoint ],
  "options": ["option_key_1", "option_key_2"],
  "hooks": ["action_name", "filter_name"],
  "admin_pages": ["page-slug"],
  "js_components": ["ComponentName"],
  "test_priority": "critical|high|medium|low",
  "updated_at": "ISO8601 timestamp or null"
}
```

## Endpoint

```json
{
  "method": "GET|POST|PUT|DELETE",
  "route": "/archm/v1/route-name",
  "auth": true,
  "required_params": ["param1", "param2"],
  "optional_params": ["param3"]
}
```

## test_priority Guide

| Priority | Criteria |
|----------|----------|
| `critical` | Data loss risk, core archiving/unarchiving, auth/security |
| `high` | Settings, search, export, analytics, background processes |
| `medium` | UI interactions, admin notices, column display |
| `low` | Promotional modals, edge cases, cosmetic features |
