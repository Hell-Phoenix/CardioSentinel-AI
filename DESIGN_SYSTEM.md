# CardioSentinel AI — Implemented Design System & Frontend Foundation

> **Status:** Implemented in `frontend/` (React + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui + Framer Motion + Recharts + Plotly.js)  
> **Primary Experience:** Dark Mode (*Telemetry Slate*) with synchronized Light Mode (*Clinical Alabaster*) and OS System mode.

---

## 1. Brand Identity & Visual Language

- **Product Name:** CardioSentinel AI
- **Brand Mark (`CardioSentinelLogo` & `public/favicon.svg`):** Precision hexagonal clinical shield framing an integrated P-QRS-T R-peak telemetry pulse (`stroke-primary` `#14B8A6` + `stroke-telemetry-cyan` `#22D3EE`).
- **Aesthetic Direction:** Precision clinical instrumentation without novelty gradients, glassmorphism clutter, or template card bloat. Clean `1px` hairline structural borders (`--border`), high-contrast numeric discipline (`tabular-nums`), and calm telemetry color coding.

---

## 2. Design Tokens (`src/index.css` & `src/config/theme.ts`)

### 2.1 Color System

| Semantic Token | Dark Theme (Primary — *Telemetry Slate*) | Light Theme (*Clinical Alabaster*) | Purpose |
| :--- | :--- | :--- | :--- |
| `--background` | `#070B14` | `#F8FAFC` | Application viewport canvas |
| `--card` | `#0E1422` | `#FFFFFF` | Cards, panels, tables, navigation rails |
| `--surface-elevated` | `#151E31` | `#F1F5F9` | Hover rows, segmented wells, subtle containers |
| `--border` / `--border-strong` | `#1E293B` / `#334155` | `#E2E8F0` / `#CBD5E1` | Hairline component dividers & focus framing |
| `--foreground` / `--muted-foreground` | `#F1F5F9` / `#94A3B8` | `#0F172A` / `#475569` | Primary headings/values vs. clinical metadata |
| `--primary` | `#14B8A6` | `#0F766E` | Clinical teal brand accents, CTAs, active nav |
| `--telemetry-cyan` | `#22D3EE` | `#0891B2` | Live ECG traces & signal studio indicators |
| `--risk-low` | `#10B981` | `#059669` | Low risk (`<5%`) / Normal Sinus verification |
| `--risk-borderline` | `#F59E0B` | `#D97706` | Borderline risk (`5–7.4%`) / Drift warnings |
| `--risk-intermediate` | `#FB923C` | `#EA580C` | Intermediate risk (`7.5–19.9%`) |
| `--risk-high` | `#EF4444` | `#DC2626` | High risk (`≥20%`) / MI or critical alerts |
| `--chart-1..5` | `#14B8A6, #38BDF8, #F59E0B, #EF4444, #818CF8` | `#0F766E, #2563EB, #D97706, #DC2626, #6366F1` | Recharts series palette |

### 2.2 Typography, Spacing, Radii & Shadows
- **Display Font (`--font-display`):** `Plus Jakarta Sans` (`600`, `700`) for brand wordmark and page headings.
- **UI Body Font (`--font-sans`):** `Inter` (`400`, `500`, `600`, `700`).
- **Telemetry / Numeric Font (`--font-mono` + `.font-mono-tabular`):** `JetBrains Mono` with `font-variant-numeric: tabular-nums` enforced on all probabilities, blood pressure readings, ECG intervals (`ms`), sampling rates (`Hz`), and subject IDs.
- **Spacing & Radii:** 4px/8px grid (`gap-4`, `gap-5`, `p-5`), radii `--radius-sm` (`6px`), `--radius-md` (`8px`), `--radius-lg` (`12px`), `--radius-xl` (`16px`).
- **Elevation:** Crisp dark inset border highlight (`--shadow-card`) and clean elevated popover shadows (`--shadow-popover`).

---

## 3. Component & Architecture Map

```text
frontend/src/
├── config/theme.ts                 # Centralized JS color getters & Plotly ECG layout theme builder
├── stores/useAppStore.ts           # Zustand persisted preferences (theme, units, ECG calibration, alerts, toasts)
├── hooks/
│   ├── useTheme.ts                 # Dark/Light/System synchronization with documentElement
│   ├── useMediaQuery.ts            # Responsive desktop (>=1280px), tablet (768–1279px), mobile (<768px)
│   └── useCommandPalette.ts        # Global Ctrl/Cmd + K listener
├── types/clinical.ts               # Canonical domain contracts aligned with API_DESIGN.md
├── data/mockData.ts                # Synthetic longitudinal patients, physiological ECG generator & benchmarks
├── components/
│   ├── brand/CardioSentinelLogo.tsx
│   ├── ui/                         # Radix/shadcn primitives (button, card, badge, input, select, controls, tabs, dialog, overlays)
│   ├── common/
│   │   ├── ClinicalStates.tsx      # RiskTierBadge, ResearchDisclaimerBanner, MetricCard, Skeleton, EmptyState, ErrorState, ToastViewport
│   │   ├── MotionPrimitives.tsx    # PageTransition, StaggerContainer, StaggerItem (MotionConfig reducedMotion="user")
│   │   └── ErrorBoundary.tsx       # ClinicalErrorBoundary recovery view
│   ├── charts/
│   │   ├── ClinicalCharts.tsx      # Recharts wrappers (Distribution, SHAP Waterfall, Trajectory, ROC, Calibration, DCA, SVG Sparkline)
│   │   └── LazyPlotlyEcg.tsx       # Code-split WebGL scattergl ECG waveform + Grad-CAM saliency + interactive calipers
│   └── layout/
│       ├── CommandPalette.tsx      # cmdk instant navigation across pages, subjects, and ECG fixtures
│       ├── ClinicalShell.tsx       # Responsive sidebar + top navigation (breadcrumbs, actions, search, alerts, theme, profile)
│       └── MarketingLayout.tsx     # Public Landing header/footer chrome
├── routes/AppRouter.tsx            # All 10 operational routes + alias redirects
└── pages/                          # Landing, Overview, Patients, PatientProfile, NewAssessment, RiskAnalysis, EcgStudio, AiIntelligence, ResearchCenter, Settings
```

---

## 4. Application Shell & Responsive Verification Matrix

- **Desktop (`>=1280px`):** Collapsible sidebar (`244px` expanded ↔ `68px` tooltip-enabled icon rail), full top utility bar with injected contextual page actions, breadcrumbs, `Ctrl+K` Search, Notifications popover, Theme toggle, and Profile dropdown.
- **Tablet (`768px–1279px`):** Sidebar automatically adapts to compact icon rail (`68px`) preserving central chart and ECG workspace width.
- **Mobile (`<768px`):** Header hamburger opens spring-animated slide-over sidebar drawer (`264px`), contextual page actions move cleanly into a responsive sub-toolbar, and tables scroll horizontally without viewport overflow.

---

## 5. Animation & Performance Principles

- **Motion Restraint:** Wrapped in `<MotionConfig reducedMotion="user">`; page transitions run `180ms` (`cubic-bezier(0.22, 1, 0.36, 1)`); card entrances stagger at `40ms`.
- **WebGL Isolation:** `plotly.js-dist-min` is dynamically imported via `import('plotly.js-dist-min')` and split into `vendor-plotly` so Landing, Overview, and Risk views load zero Plotly bytes on initial render.
