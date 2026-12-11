---
name: "Sổ Đầu Tư — Cool Mineral Slate"
description: "A calm, high-precision light-mode financial ledger system pairing deep oceanic navy and jade accents with crisp tabular typography."
---

## Overview

**Sổ Đầu Tư** is designed for Vietnamese individual and family investors consolidating multiple asset channels—stocks, term savings, fund certificates, and auto-yield accounts—into a single, trustworthy ledger. The visual style blends **Minimalism** with **Corporate / Modern** precision: cool mineral slate surfaces, soft tonal layering, subtle `1px` borders, and crisp tabular figures that prioritize scannability and effortless data entry without trading-terminal clutter.

## Colors

The palette anchors on a Cool Mineral Slate foundation (`#F8F9FB` surface, `#FFFFFF` elevated cards) paired with a deep oceanic navy **Primary** (`#00324B` / `#1B4965` container) for primary actions and active navigation, and a calm **Secondary** jade (`#006A60`) for yield and growth signals. Semantic status tokens (`success`, `warning`) are reserved strictly for financial gains, losses, and transaction states.

```yaml
colors:
  success: "#137333"
  on-success: "#FFFFFF"
  success-container: "#E6F4EA"
  on-success-container: "#0D5022"
  warning: "#9A5B00"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#5C3600"
  light:
    primary: "#00324B"
    on-primary: "#FFFFFF"
    primary-container: "#1B4965"
    on-primary-container: "#C9E6FF"
    secondary: "#006A60"
    on-secondary: "#FFFFFF"
    secondary-container: "#8CF5E4"
    on-secondary-container: "#003731"
    tertiary: "#452900"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#603E0D"
    on-tertiary-container: "#FFDDB8"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F8F9FB"
    on-background: "#191C1E"
    surface: "#F8F9FB"
    surface-dim: "#D8DADC"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F4F6"
    surface-container: "#ECEEF0"
    surface-container-high: "#E6E8EA"
    surface-container-highest: "#E0E3E5"
    on-surface: "#191C1E"
    surface-variant: "#DEE3EA"
    on-surface-variant: "#41474D"
    outline: "#72787E"
    outline-variant: "#C1C7CE"
    inverse-surface: "#2D3133"
    inverse-on-surface: "#EFF1F3"
    inverse-primary: "#A1CCED"
  dark:
    primary: "#A1CCED"
    on-primary: "#00344E"
    primary-container: "#1B4965"
    on-primary-container: "#C9E6FF"
    secondary: "#6FD8C8"
    on-secondary: "#003731"
    secondary-container: "#30A193"
    on-secondary-container: "#00201C"
    tertiary: "#F0BD81"
    on-tertiary: "#472A00"
    tertiary-container: "#603E0D"
    on-tertiary-container: "#FFDDB8"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101415"
    on-background: "#E0E3E5"
    surface: "#101415"
    surface-dim: "#101415"
    surface-bright: "#363A3B"
    surface-container-lowest: "#0B0F10"
    surface-container-low: "#191C1E"
    surface-container: "#1D2022"
    surface-container-high: "#272A2C"
    surface-container-highest: "#323537"
    on-surface: "#E0E3E5"
    surface-variant: "#41474D"
    on-surface-variant: "#C1C7CE"
    outline: "#8B9198"
    outline-variant: "#41474D"
    inverse-surface: "#E0E3E5"
    inverse-on-surface: "#2D3133"
    inverse-primary: "#386380"
```

## Typography

A three-role pairing built for financial clarity and full Vietnamese diacritic legibility: **Space Grotesk** for geometric, authoritative headings and KPI figures; **Commissioner** for clean, readable body copy, form labels, and table descriptions; and **Space Mono** for stock tickers, dates, and aligned tabular amounts.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Space Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The desktop workspace uses a **Left Category Rail + Fluid Main Workspace** layout (`240px` fixed rail + fluid ledger area, max container `1440px`). Density is **Compact High-Signal** so investors can scan 8–12 transactions above the fold without losing clarity. A strict `4px` base grid governs all padding and gaps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **Tonal layers** and **Low-contrast outlines** (`1px` `outline-variant` borders) rather than heavy drop shadows. The app shell sits on `surface` (`#F8F9FB`), summary cards and the transaction table sit on `surface-container-lowest` (`#FFFFFF`), and inline edit panels or hover states step gently to `surface-container-low` (`#F2F4F6`).

## Shapes

**Soft Precision** geometry keeps controls approachable yet structured: `8px` (`DEFAULT`) for cards, table containers, and form inputs; `6px` (`sm`) for buttons and inline badges; `4px` (`xs`) for compact status pills; and `9999px` (`full`) for filter chips.

```yaml
rounded:
  xs: 4px
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, fast, and utilitarian—supporting rapid bookkeeping without distracting from numbers. Interactive hover and focus transitions complete in `100ms`, while inline row expansions and confirmation drawers ease in smoothly at `180ms`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice**: Calm, transparent, and precise—Vietnamese financial terminology without jargon or hype.
- **Capitalisation**: Sentence case for headings, buttons, and table headers (e.g., *Thêm giao dịch*, *Lọc theo loại tài sản*, *Mã tài sản*).
- **Terminology**: Use consistent Vietnamese terms for the 4 channels: *Cổ phiếu*, *Tiết kiệm*, *Chứng chỉ quỹ*, *Tự động sinh lời*.
- **Button and action labels**: Direct verb phrases (*Thêm giao dịch*, *Lưu thay đổi*, *Cập nhật*, *Xóa*, *Hủy bỏ*).
- **Numbers & dates**: Vietnamese currency formatted with dot separators and `₫` suffix (e.g., `125.000.000 ₫`), percentages with `+`/`-` sign (e.g., `+12,4%`), and dates in `DD/MM/YYYY` format using `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
