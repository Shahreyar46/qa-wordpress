# QA Jest — React Component + JS Utility Test Generator

Generates TypeScript Jest tests for React components and JavaScript utilities in the WordPress admin. Tests behaviour — what the user sees — not implementation details.

---

## File Structure

```
jest/
├── setup.ts                              ← jest-dom + WP globals setup
├── tsconfig.json                         ← Jest-specific TS config
├── __mocks__/
│   ├── @wordpress/
│   │   ├── api-fetch.ts                  ← mock WP REST calls
│   │   ├── i18n.ts                       ← mock translations
│   │   └── data.ts                       ← mock WP data store
│   └── fileMock.ts                       ← mock static assets
└── __tests__/
    ├── components/
    │   └── {ComponentName}.test.tsx      ← one file per component
    └── utils/
        └── {utilName}.test.ts            ← one file per utility
```

---

## Setup File

```typescript
// jest/setup.ts
import '@testing-library/jest-dom';

// Mock WP globals not covered by __mocks__
global.wp = {
    hooks: {
        addAction: jest.fn(),
        addFilter: jest.fn(),
        doAction: jest.fn(),
        applyFilters: jest.fn((_hook, value) => value),
    },
} as any;

// Mock browser APIs unavailable in jsdom
Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
    })),
});
```

---

## Mock Files

```typescript
// jest/__mocks__/@wordpress/api-fetch.ts
const apiFetch = jest.fn();
export default apiFetch;

// jest/__mocks__/@wordpress/i18n.ts
export const __ = (str: string) => str;
export const _e = (str: string) => str;
export const _n = (single: string, _plural: string, n: number) => n === 1 ? single : _plural;
export const sprintf = (str: string, ...args: string[]) =>
    args.reduce((s, arg) => s.replace('%s', arg), str);

// jest/__mocks__/fileMock.ts
module.exports = 'test-file-stub';
```

---

## Component Test Template

```typescript
// jest/__tests__/components/{ComponentName}.test.tsx
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import apiFetch from '@wordpress/api-fetch';
import { {ComponentName} } from '../../src/components/{ComponentName}';

jest.mock('@wordpress/api-fetch');
const mockApiFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

describe('{ComponentName}', () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // ── Render ───────────────────────────────────────────────

    it('renders without crashing', () => {
        render(<{ComponentName} {...defaultProps} />);
        expect(screen.getByTestId('{component-testid}')).toBeInTheDocument();
    });

    it('renders all required elements in default state', () => {
        render(<{ComponentName} {...defaultProps} />);

        expect(screen.getByTestId('{action-btn}')).toBeInTheDocument();
        expect(screen.getByTestId('{status-label}')).toHaveTextContent('Default Label');
    });

    // ── Interaction ──────────────────────────────────────────

    it('should call API with correct params when action button clicked', async () => {
        const user = userEvent.setup();
        mockApiFetch.mockResolvedValueOnce({ success: true });

        render(<{ComponentName} {...defaultProps} />);
        await user.click(screen.getByTestId('{action-btn}'));

        expect(mockApiFetch).toHaveBeenCalledWith(expect.objectContaining({
            path: '/wp-json/{namespace}/v1/{endpoint}',
            method: 'POST',
            data: expect.objectContaining({ id: defaultProps.id }),
        }));
    });

    it('should disable action button while request is pending', async () => {
        const user = userEvent.setup();
        // Never resolves — simulates pending state
        mockApiFetch.mockImplementationOnce(() => new Promise(() => {}));

        render(<{ComponentName} {...defaultProps} />);
        await user.click(screen.getByTestId('{action-btn}'));

        expect(screen.getByTestId('{action-btn}')).toBeDisabled();
    });

    // ── Success state ────────────────────────────────────────

    it('should show success notice after successful API call', async () => {
        const user = userEvent.setup();
        mockApiFetch.mockResolvedValueOnce({ success: true, message: 'Saved' });

        render(<{ComponentName} {...defaultProps} />);
        await user.click(screen.getByTestId('{action-btn}'));

        await waitFor(() => {
            expect(screen.getByTestId('success-notice')).toBeInTheDocument();
        });
        expect(screen.getByTestId('success-notice')).toHaveTextContent('Saved');
    });

    it('should re-enable action button after successful API call', async () => {
        const user = userEvent.setup();
        mockApiFetch.mockResolvedValueOnce({ success: true });

        render(<{ComponentName} {...defaultProps} />);
        await user.click(screen.getByTestId('{action-btn}'));

        await waitFor(() => {
            expect(screen.getByTestId('{action-btn}')).not.toBeDisabled();
        });
    });

    // ── Error state ──────────────────────────────────────────

    it('should show error notice when API call fails', async () => {
        const user = userEvent.setup();
        mockApiFetch.mockRejectedValueOnce(new Error('Server error'));

        render(<{ComponentName} {...defaultProps} />);
        await user.click(screen.getByTestId('{action-btn}'));

        await waitFor(() => {
            expect(screen.getByTestId('error-notice')).toBeInTheDocument();
        });
        expect(screen.getByTestId('error-notice')).toHaveTextContent(/server error/i);
    });

    it('should re-enable action button after failed API call', async () => {
        const user = userEvent.setup();
        mockApiFetch.mockRejectedValueOnce(new Error('fail'));

        render(<{ComponentName} {...defaultProps} />);
        await user.click(screen.getByTestId('{action-btn}'));

        await waitFor(() => {
            expect(screen.getByTestId('{action-btn}')).not.toBeDisabled();
        });
    });

    // ── Props variations ─────────────────────────────────────

    it('should render in disabled state when disabled prop is true', () => {
        render(<{ComponentName} {...defaultProps} disabled={true} />);
        expect(screen.getByTestId('{action-btn}')).toBeDisabled();
    });
});

// Test data factory
const defaultProps = {
    id: 123,
    // add required props
};
```

---

## Toggle Component Test Pattern

```typescript
// Pattern for toggle/checkbox components (common in WP Dark Mode)
describe('DarkModeToggle', () => {

    it('should render as off by default', () => {
        render(<DarkModeToggle initialValue={false} onChange={jest.fn()} />);

        const toggle = screen.getByTestId('dark-mode-toggle');
        expect(toggle).toHaveAttribute('aria-checked', 'false');
        expect(toggle).not.toHaveClass('active');
    });

    it('should call onChange with true when toggled on', async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();

        render(<DarkModeToggle initialValue={false} onChange={onChange} />);
        await user.click(screen.getByTestId('dark-mode-toggle'));

        expect(onChange).toHaveBeenCalledWith(true);
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('should update aria-checked after toggle', async () => {
        const user = userEvent.setup();

        render(<DarkModeToggle initialValue={false} onChange={jest.fn()} />);
        await user.click(screen.getByTestId('dark-mode-toggle'));

        expect(screen.getByTestId('dark-mode-toggle')).toHaveAttribute('aria-checked', 'true');
    });

    it('should be keyboard accessible via Enter key', async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();

        render(<DarkModeToggle initialValue={false} onChange={onChange} />);
        screen.getByTestId('dark-mode-toggle').focus();
        await user.keyboard('{Enter}');

        expect(onChange).toHaveBeenCalledWith(true);
    });
});
```

---

## Utility Function Test Template

```typescript
// jest/__tests__/utils/{utilName}.test.ts
import { {utilFunction} } from '../../src/utils/{utilName}';

describe('{utilFunction}', () => {

    // Happy path
    it('should return correct result for valid input', () => {
        expect({utilFunction}('valid-input')).toBe('expected-output');
    });

    // Edge cases
    it('should return empty string for empty input', () => {
        expect({utilFunction}('')).toBe('');
    });

    it('should handle null input gracefully', () => {
        expect(() => {utilFunction}(null as any)).not.toThrow();
    });

    // Boundary values
    it.each([
        ['minimum', 0, 'expected-min'],
        ['maximum', 100, 'expected-max'],
        ['negative', -1, 'expected-negative'],
    ])('should handle %s value correctly', (_name, input, expected) => {
        expect({utilFunction}(input)).toBe(expected);
    });
});
```

---

## jest.config.js

```javascript
/** @type {import('jest').Config} */
module.exports = {
    testEnvironment: 'jsdom',
    roots: ['<rootDir>/jest/__tests__'],
    setupFilesAfterFramework: ['<rootDir>/jest/setup.ts'],
    transform: {
        '^.+\\.[jt]sx?$': ['babel-jest', {
            presets: [
                ['@babel/preset-env', { targets: { node: 'current' } }],
                ['@babel/preset-react', { runtime: 'automatic' }],
                '@babel/preset-typescript',
            ],
        }],
    },
    moduleNameMapper: {
        '^@wordpress/(.*)$': '<rootDir>/jest/__mocks__/@wordpress/$1',
        '\\.(css|scss|png|jpg|svg)$': '<rootDir>/jest/__mocks__/fileMock.ts',
    },
    collectCoverageFrom: [
        '../{plugin-slug}/src/**/*.{ts,tsx}',
        '!**/__tests__/**',
        '!**/node_modules/**',
    ],
    coverageThresholds: {
        global: {
            branches: 70,
            functions: 80,
            lines: 80,
            statements: 80,
        },
    },
    coverageReporters: ['text', 'lcov', 'html'],
};
```

---

## What to Generate Per Feature

For each feature with JS components (from `feature-map.json` `js_components` array):

| Component type | Tests to generate |
|---------------|------------------|
| Action button | render, click→API call, loading state, success, error, re-enable |
| Toggle | off state, on state, onChange callback, keyboard (Enter/Space), aria-checked |
| Form input | render, validation, onChange, submit, error display |
| Data display | renders with data, renders empty state, renders loading |
| Modal | opens, closes, confirm action, cancel action |

---

## NEVER use fireEvent — always userEvent.setup()

`fireEvent` dispatches synthetic DOM events that bypass real browser behavior:
- Skips pointer events, hover, focus sequencing
- Misses accessibility tree updates
- Produces false positives (tests pass but real users can't interact)

Always:

```js
import userEvent from '@testing-library/user-event';

test('should save when button clicked', async () => {
    const user = userEvent.setup();
    render(<MyComponent />);
    await user.click(screen.getByRole('button', { name: /save/i }));
    expect(mockFn).toHaveBeenCalled();
});
```

---

## Rules

- All test files in TypeScript (`.tsx`/`.ts`) — no `.js`
- `userEvent.setup()` not `fireEvent` — userEvent simulates real browser events; **`fireEvent` is banned**
- `jest.clearAllMocks()` in `beforeEach` — test isolation
- Mock WP globals in `__mocks__/` — never let real WP run in Jest
- Test behaviour not implementation — assert what renders, not internal state
- Coverage threshold: 80% lines on all components
- Keyboard accessibility test on every interactive component
- `it.each()` for boundary value tests — cleaner than repeated `it()` blocks
