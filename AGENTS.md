# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## Commands

```bash
# Development
npm run dev              # Webpack dev server (hot reload)
npm run dev:secure       # Webpack dev server with HTTPS

# Build
npm run build            # Build both library and standalone versions
npm run build:lib        # Build npm library only (externals: react, react-dom)
npm run build:compatibility  # Build standalone CDN version (bundles react)

# Test
npm test                        # Lint + all tests (widgets and packages)
npm run traitify:test           # Widget tests with coverage
npm run traitify:test:watch     # Watch mode
npm run traitify:test:warnings  # Surface console errors/warnings jest hides on passing runs
npm run traitify:jest -- <path/to/test.test.js>          # Single test file
npm run traitify:jest -- --testNamePattern="pattern"     # By name
npm run traitify:jest -- <path/to/test.test.js> -u       # Update snapshots

# Lint
npm run lint             # Check
npm run lint:fix         # Auto-fix
```

Note: a green test run can still hide `console.error`/`console.warn` output (e.g. "Unmocked Fetch" from
`test/support/container/http.js`, React warnings) — jest buffers console output for passing tests in a
multi-file run. `npm run traitify:test:warnings` re-runs with `--verbose` (which prints it) and greps for
`console.error`/`console.warn`. Run it after test or data-fetching changes. It only reports warnings, so
use `npm run traitify:test` for pass/fail.

## Architecture

Traitify Widgets is a React widget library for personality assessments, surveys, and career results. It ships as both an npm package (`build/traitify.js`) and a standalone CDN bundle (`build/standalone.js`).

### Entry Points

- `src/index.js` — default export is a `Traitify` instance with the `Cache`, `Components`, and `GraphQL` classes attached (e.g. `new Traitify.Cache()` in the CDN build); also exports the `Traitify` class plus `Cache`, `Components`, `GraphQL`, `Http`, `I18n`, `Listener`, and all hooks
- `src/hooks.js` — re-exports the public custom React hooks

### Rendering Modes

The `Renderer` (`src/lib/renderer.js`) resolves a component name string by splitting on `.` and walking the components object (via `src/lib/common/component-from-string.js`). Each resolved component is mounted inside a `Container` (which provides RecoilRoot, Theme, ErrorBoundary, and State).

There are three ways a component ends up on screen:

1. **State-driven (`Default` component)** — When a single DOM target is passed with no component name (e.g. `Traitify.render("#my-div")`), the `Default` component (`src/components/default.js`) is rendered. It reads `useActive()` and `useOrder()` from Recoil state and decides what to show:
   - Order skipped, no active assessment, or active loading → `<Status />`
   - Active assessment complete → `<Results />`
   - Active external assessment in progress → `<Status />`
   - Any other active assessment in progress → `<Survey />`

2. **Named component** — The caller specifies which component to mount by name (e.g. `Traitify.render({Survey: "#div1", Results: "#div2"})`). Dot notation drills into the components tree (e.g. `"Results.Career.Container"`). The component still reads state from Recoil but always renders that specific component regardless of assessment state.

3. **Direct React use** — Components and hooks exported from the package can be used directly in a React app without the `Traitify` class, as long as the consuming app wraps them in a `Container`.

### Core Classes (`src/lib/`)

- **`traitify.js`** — Main class. Holds `http`, `i18n`, `listener`, `options`, and `renderer`. `render(targets)` maps component names to DOM selectors.
- **`renderer.js`** — Creates React roots, wraps components in `Container`, manages lifecycle.
- **`listener.js`** — Custom event emitter (`on`, `off`, `trigger`, `value`). Used for cross-component communication.
- **`http/`** — API client for `https://api.traitify.com`. Supports REST and GraphQL (queries in `src/lib/graphql/`).
- **`i18n.js`** — Loads translations from `src/lib/i18n-data/` (27 locales, registered in `index.js`). Falls back to `en-us`.
- **`cache.js`** — Storage wrapper (`sessionStorage` by default) with TTL support.

### Component Structure (`src/components/`)

- **`container/`** — Root wrapper: `RecoilRoot` → `Theme` → `ErrorBoundary` → `State`. `Theme` renders the `.traitify--container` root (color scheme class plus runtime theme defaults, see Theming). `State` handles initialization and syncs props into Recoil atoms.
- **`survey/`** — Routes to `PersonalitySurvey`, `CognitiveSurvey`, `GenericSurvey`, or `RJPSurvey` based on assessment type.
- **`results/`** — Shows skipped/redacted states, then routes by `active.surveyType` (cognitive, external/generic → report, RJP), and for personality by `results.scoring_scale` (financial risk), `results.assessment_type` (attract), or the `report` option (candidate/employee/manager).
- **`status/`** — Assessment, Error, Loading, Redacted, Skipped, and Timeout states.
- **`report/`** — AttractReport, CandidateReport, EmployeeReport, ManagerReport.

### State Management

Recoil atoms and selectors live in `src/lib/recoil/` (one module per area: `base`, `options`, `order`, `assessment(s)`, `benchmark`, `recommendation(s)`, `guide`, `career`, `jobs`, `survey`, `organization`, `feedback`, `cache`). `base.js` holds the core IDs (`benchmarkID`, `orderID`, `profileID`, etc.), and `order.js` derives the order and its status. The `State` container component synchronizes external props into these atoms via effects.

### Custom Hooks (`src/lib/hooks/`)

Hooks abstract all data access from components. Key patterns:
- Data fetching: `useAssessment`, `useResults`, `useCareers`, `useBenchmark`, `useGuide`
- Config access: `useOption`, `useSetting`, `useActive`
- Events: `useListener`, `useComponentEvents`
- API: `useHttp`, `useGraphql`, `useI18n`, `useTranslate`

### CSS Modules

SCSS modules use the naming pattern `traitify--[path]--[local]` for namespacing (configured in `webpack.config.js`), producing classes like `traitify--components-results-cognitive-chart---container`. Consumers target these generated classes in their own CSS (including setting `--traitify-*` overrides on them), so treat them as effectively public. Identity-obj-proxy is used in tests.

### Theming

Colors come from the theme maps in `src/style/variables.scss` (light and dark schemes). Components read them with `@include theme("background", "rank-high")`. Each component's root `%container` (`src/style/extends.scss`) resolves every theme color as:

```css
--private-traitify-rank-high: var(--traitify-rank-high, var(--private-traitify-data-rank-high, #3BCEAC));
```

1. `--traitify-<name>` — public override set by consumers (`:root`, a wrapper, or a component's generated class)
2. `--private-traitify-data-<name>` — runtime default set inline by `Theme` (the benchmark's `rank-high`/`rank-medium`/`rank-low` colors, once the order is completed)
3. The static default from the theme map

Keep the variables resolved per `%container`; resolving them once at the root would ignore consumer overrides set on component classes.

### Test Setup

Jest config at `test/jest.config.js`. Module paths include `src/`, `test/`, and `scripts/`. Fake timers are enabled globally. Test support utilities in `test/support/`:
- `component-handler.js` — renders components (wrapped in `Container`) and exposes the tree/instance
- `hooks/use-container.js` — `useContainer()` sets up the test container (mocked `http`, `cache`, `listener`) with default settings/translations mocks
- `container/http.js` — fetch mocks (`mockAssessment`, `mockBenchmark`, `mockRecommendation`, …, plus `use*` versions that run in `beforeEach`); an unmocked request logs "Unmocked Fetch" via `console.error`
- `container/options.js` — option mocks
- `data/` — fixtures

Completed personality fixtures carry `recommendations`, which sets a benchmark ID, so results tests request the benchmark. Tests that don't care about it call `useBenchmarkFallback()` (no benchmark); tests that do use `useBenchmark(benchmark)`.

### Build Modes

- **Library** (`build:lib`): React/react-dom are externals; consumers provide them.
- **Standalone** (`build:compatibility`): React bundled in; includes `regenerator-runtime` and `core-js` polyfills for CDN usage.

## Packages (Monorepo)

- `packages/i18n-sync/` — Translation sync tool (`npm run i18n:sync`)
