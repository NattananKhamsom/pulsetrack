# TVDL Design Tokens (OKLCH, Typography & Motion)

All palette choices preserve TVDL v4's **non-judgmental sports-science aesthetic** — calm dark surfaces with perceptually uniform contrast and zero red/green evaluative bias.

---

## 1. OKLCH Neutral Surface & Text Ladder

Using OKLCH keeps luminance steps visually even across dark surfaces without muddy greys:

| Role | OKLCH | Approximate Hex | Usage |
|---|---|---|---|
| Canvas (`bg-canvas`) | `oklch(0.145 0.005 260)` | `#0A0A0D` | Page background |
| Surface 1 (`bg-surface`) | `oklch(0.190 0.006 260)` | `#141418` | Primary cards / sections |
| Surface 2 (`bg-elevated`) | `oklch(0.225 0.008 260)` | `#1B1B22` | Inputs, nested metric tiles, hover states |
| Border subtle | `oklch(0.280 0.008 260)` | `#26262E` | Hairline dividers (`1px`) |
| Border interactive | `oklch(0.360 0.012 260)` | `#3A3A46` | Hover/active control borders |
| Text primary | `oklch(0.965 0.004 260)` | `#F4F4F6` | Headings, key numbers (`>= 12:1` on Surface 1) |
| Text secondary | `oklch(0.760 0.008 260)` | `#AFAFB8` | Labels, descriptions (`>= 6.5:1` on Surface 1) |
| Text muted | `oklch(0.600 0.008 260)` | `#82828E` | Units, citations, metadata (`>= 4.5:1` on Surface 1) |

> **Contrast Guard:** Avoid dark grey body text like `#666666` or `#71717A` on `#141414` for important explanations; keep readable notes at `>= oklch(0.65 0.008 260)` (`#8E8E98` or lighter).

---

## 2. Semantic Accent & Intensity Zone Tokens (Fixed)

Keep exact parity with `ZONE_DISPLAY` in `src/lib/constants/distributionConfig.ts`:

| Token | OKLCH | Hex | Meaning |
|---|---|---|---|
| Zone: `heavy` | `oklch(0.585 0.205 277)` | `#6366F1` | Heavy (`>= 80% 1RM` or `1–8` reps) + primary brand accent |
| Zone: `moderate` | `oklch(0.745 0.145 232)` | `#38BDF8` | Moderate (`70–79.9% 1RM` or `9–11` reps) |
| Zone: `light` | `oklch(0.695 0.032 257)` | `#94A3B8` | Light (`< 70% 1RM` or `>= 12` reps) |
| Zone: `unclassified` | `oklch(0.445 0.010 260)` | `#52525B` | Unclassified (`unclassified` load type or `external` with `0 kg`) |
| Notice / Validation (non-diagnostic) | `oklch(0.800 0.130 82)` | `#FBBF24` (soft amber bg `/10`) | Form validation errors only (never used to judge training quality) |

### SVG Muscle Map Monochromatic Scale (Relative to User's Own Max)
- `0 sets/wk`: `oklch(0.205 0.006 260)` (`#18181B`)
- `1–25% of max`: `oklch(0.320 0.115 277)` (`#312E81`)
- `26–50% of max`: `oklch(0.455 0.195 277)` (`#4338CA`)
- `51–75% of max`: `oklch(0.585 0.205 277)` (`#6366F1`)
- `76–100% of max`: `oklch(0.680 0.165 277)` (`#818CF8`)

---

## 3. Typography & Thai/Numeral Craft

- **Fonts:** `Geist` (`--font-geist-sans`) for UI + clean Thai system fallback (`"Noto Sans Thai"`, `"IBM Plex Sans Thai"`, `-apple-system`), `Geist Mono` (`--font-geist-mono`) for dense numeric tags.
- **Tabular Numerals (`tabular-nums`):**
  - Apply Tailwind `tabular-nums` on EVERY number that sits in a list, table, stacked bar readout, input, or KPI tile (`setsPerWeek`, `daysPerWeek`, `delta`, `zoneShare`, `1RM`, `weight`, `reps`, `set_number`).
  - Right-align numeric columns in tables so decimal points (`2.0`, `10.5`, `0.6`) stack vertically.
- **Thai Legibility:**
  - Thai script carries stacked tone marks above/below vowels — never use `leading-none` or tight `leading-tight` on multi-line Thai copy. Use `leading-relaxed` (`1.625`) for paragraphs and at least `leading-normal` (`1.5`) for badges/buttons.
  - Keep page headings crisp (`text-xl sm:text-2xl font-bold tracking-tight`) and avoid `uppercase` on Thai text (Thai has no uppercase and `tracking-wider` breaks Thai character kerning).

---

## 4. Spacing, Touch Targets & Motion

- **Touch Targets (Gym Mobile Ergonomics):**
  - All primary buttons, set completion checkboxes, weight/rep inputs, and modal close buttons must be **`>= 44×44px`** (`min-h-11` / `h-11`) on mobile (`< 768px`) so users can tap reliably one-handed between sets.
  - Maintain at least `8px` (`gap-2`) separation between adjacent tappable controls (especially Delete vs. Complete set buttons!).
- **Motion:**
  - Keep transitions short and functional: `transition-colors duration-150`, bar width transitions `duration-300 ease-out`.
  - Respect `@media (prefers-reduced-motion: reduce)` — disable non-essential transitions.
  - Never animate celebratory effects or pulsing alert indicators.
