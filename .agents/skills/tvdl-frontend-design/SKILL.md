---
name: tvdl-frontend-design
description: >-
  Frontend engineering and visual design system skill tailored specifically for
  TVDL / PulseTrack (Next.js + Tailwind CSS 4 + Recharts + SVG). Use whenever
  designing, styling, refactoring, or polishing UI components, pages, charts,
  forms, responsive mobile layouts, or visual hierarchy in pulsetrack while
  strictly preserving v4 non-judgmental scientific rules.
---

# TVDL Frontend & Design Engineering Skill

Use this skill alongside [tvdl-pulsetrack](../tvdl-pulsetrack/SKILL.md) for any UI, styling, layout, or visual craft work in `pulsetrack/`.

**Design Identity:** *Calm Sports-Science Instrument* — crisp dark surfaces, quiet typographic hierarchy, perceptually uniform **OKLCH** neutral tones, exact `tabular-nums` alignment for training metrics, and effortless one-handed mobile ergonomics in a gym.

---

## 1. Mandatory Pre-Code Design Declaration

Before writing or refactoring any non-trivial UI component or page, declare these 5 choices briefly in your plan:

1. **Surface & Elevation Ladder:** Exact background / card / nested-surface OKLCH roles (max 3 visible tiers — avoid card-inside-card-inside-card nesting).
2. **Typography & Numeral Alignment:** Thai + Latin line-height harmony (`leading-relaxed` for Thai prose), explicit `tabular-nums` on every set count, weight, rep, `%1RM`, `setsPerWeek`, `daysPerWeek`, `zoneShare`, and `delta`.
3. **Color Budget (Strictly Non-Judgmental):** Neutral chrome + the 4 fixed intensity-zone hues (`heavy`, `moderate`, `light`, `unclassified`) only. Zero decorative rainbow badges; **never** red/green pass/fail cues.
4. **Density & Gym Ergonomics:** Desktop scannable table/grid density vs. mobile one-handed tap targets (`>= 44×44px`), thumb-zone primary actions, and zero horizontal overflow at `375px`.
5. **Motion Restraint:** Subtle, functional state transitions only (`150–200ms ease-out`, respecting `prefers-reduced-motion`). No celebratory animations, bounce gimmicks, or confetti.

---

## 2. Anti-Cliché & Scientific Integrity Rules

| Avoid (AI Slop / v4 Violations) | Do Instead (TVDL Craft) |
|---|---|
| Red/green badges, checkmarks meaning "passed", health rings, glowing neon gradients | Neutral OKLCH palette (Indigo / Sky / Slate / Zinc); place user numbers beside cited guideline values without verdict |
| Generic `rounded-2xl` cards wrapped inside 3 nested borders with heavy drop shadows | Flat, crisp 1px hairline borders (`oklch` low-contrast dividers), generous breathing room, clear typographic weight contrast |
| Proportional digits causing columns (`2.0`, `10.5`, `+1.3`) to jitter or misalign | Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to every numeric readout, input, table cell, and chart axis |
| Tiny `28px` mobile buttons or `<input type="number">` traps (`030` leading-zero bug) | `min-h-[44px] min-w-[44px]` touch targets on mobile, `type="text" inputMode="decimal"\|"numeric"`, select-all on focus |
| Re-sorting the 10 muscle groups by highest volume or hiding zero-set groups | Always preserve fixed sort order `1–10` (`chest` → `calves`) and render `0.0` cleanly without `zoneShare` |
| Hiding data-size context or estimation caveats inside collapsed footnotes | Keep the data-size badge (`ข้อมูล X วัน · Y เซสชัน · Z เซต`), scope disclaimer, and `"ประมาณจากจำนวนครั้ง"` / `"โดยประมาณ"` visible at glance |

---

## 3. Detailed Design References (Load On Demand)

- **OKLCH color tokens, typography scale, Thai legibility & `tabular-nums` rules:** [references/design-tokens.md](./references/design-tokens.md)
- **Page-by-page layout hierarchy (Dashboard, Logger, 1RM, Exercises, History) & pre-ship QA checklist:** [references/page-patterns.md](./references/page-patterns.md)

---

## 4. UI Verification Checklist (Run Before Completing Any Frontend Task)

1. **Type & Build Check:** `cd pulsetrack && npx tsc --noEmit && npm test` (and `npx next build --webpack` for route/layout changes).
2. **Non-Judgmental Audit:** Confirm zero red/green evaluation colors, zero forbidden v3 words (`Optimal`, `Alert`, `Health Score`, `สมดุล`), and presence of mandatory data-size & scope labels.
3. **Responsive & Touch Audit:** Verify `375px` mobile (no horizontal scroll, bottom-nav clearance `pb-20`, tap targets `>= 44px`) and `1280px` desktop (clean alignment, readable max-width).
4. **Thai + Numeral Check:** Verify Thai diacritics/tone marks are never clipped (`line-clamp` with adequate `leading-relaxed`) and every metric column uses `tabular-nums`.
5. **Accessibility Check:** Visible `focus-visible` ring on all buttons/links/inputs, explicit `aria-label` on icon-only buttons and set inputs, sufficient text contrast (`>= 4.5:1` for body text, `>= 3:1` for large text/controls).
