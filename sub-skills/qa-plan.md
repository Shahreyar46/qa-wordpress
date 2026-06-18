# QA Plan — Test Plan Writer

Reads `QA Docs/feature-map.json` and writes `QA Docs/test-plan.md` — a human-readable test plan covering every feature across all test layers.

---

## Structure of test-plan.md

```markdown
# ArchiveMaster QA Test Plan
Generated: {date} | Version: free {x} / pro {x}

## Coverage Summary
| Layer | Test Count | Status |
|-------|-----------|--------|
| Unit (PHPUnit) | N | ✅ Generated |
| Integration (WPUnit) | N | ✅ Generated |
| API (REST) | N | ✅ Generated |
| E2E (Playwright) | N | ✅ Generated |
| JS (Jest) | N | ✅ Generated |

---

## Feature: {feature-name}
**Priority:** critical/high/medium/low
**Plugins:** free / pro

### Unit Tests
- [ ] TC-001: {test case description}
  - **Given:** precondition
  - **When:** action
  - **Then:** expected result

### Integration Tests
- [ ] TC-002: ...

### API Tests
- [ ] TC-003: POST /archm/v1/archive-post — valid order ID returns 200 with success:true
- [ ] TC-004: POST /archm/v1/archive-post — unauthenticated returns 401
- [ ] TC-005: POST /archm/v1/archive-post — invalid order ID returns 400

### E2E Tests
- [ ] TC-006: User can archive an order from WooCommerce order list

### JS Tests
- [ ] TC-007: Archive button component renders with correct props
```

---

## Test Case Rules

Every feature must have test cases for:
1. **Happy path** — normal successful operation
2. **Auth/permissions** — unauthenticated, wrong role
3. **Validation** — invalid input, missing required fields
4. **Edge cases** — empty data, large datasets, concurrent operations
5. **Error states** — DB failure, network timeout, missing dependency

REST endpoints always get:
- Unauthenticated request → 401
- Insufficient permissions → 403
- Valid request → 200 + correct response shape
- Invalid input → 400 + error message

---

## Update Mode

When called for a specific feature:
1. Find existing test cases for that feature in `test-plan.md`
2. Keep passing test cases, mark changed ones with `[UPDATED]`
3. Add new test cases for new functionality
4. Never delete test cases — mark removed functionality as `[DEPRECATED]`

---

## Priority Order

Write test cases in this order:
1. Critical features first (archiving, data integrity)
2. High priority (settings, search, export)
3. Medium (UI, notices)
4. Low (edge cases, promos)
