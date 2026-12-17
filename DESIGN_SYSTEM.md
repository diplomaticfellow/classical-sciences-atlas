# Al-Baṣīrah Design System v3.0

## Color Palette (Editorial Aesthetic)

All colors use **oklch()** color space for perceptual consistency and accessibility.

### Core Colors

| Token | Purpose | Hex | oklch | Usage |
|-------|---------|-----|-------|-------|
| **Ground** | Deep dark background | `#0D0D0D` | `oklch(0.05 0.003 50)` | Page background, primary surface |
| **Crimson** | Rich accent (active, hover, highlights) | `#710912` | `oklch(0.33 0.18 10)` | Buttons, highlights, marks |
| **Espresso** | Dark surface, borders | `#362822` | `oklch(0.19 0.012 42)` | Card backgrounds, borders, shadows |
| **Parchment** | Light text, primary foreground | `#EFE5D2` | `oklch(0.90 0.025 76)` | Body text, light surfaces |
| **Gold** | Warm accent, secondary highlight | `#C28D39` | `oklch(0.63 0.14 68)` | Decorative elements, secondary emphasis |

### Secondary Colors (Derived from Core)

```oklch
--surface-dark:     oklch(0.08 0.004 48)   /* Darker surface for depth */
--surface-medium:   oklch(0.14 0.007 50)   /* Medium depth (cards) */
--surface-light:    oklch(0.19 0.009 48)   /* Lighter surface */
--text-primary:     oklch(0.90 0.025 76)   /* Primary text (parchment) */
--text-secondary:   oklch(0.72 0.018 70)   /* Secondary text (lighter gold) */
--text-muted:       oklch(0.55 0.014 65)   /* Muted text */
--border-dark:      oklch(0.27 0.012 50)   /* Dark borders */
--border-light:     oklch(0.42 0.015 55)   /* Light borders */
--accent-primary:   oklch(0.33 0.18 10)    /* Crimson (active) */
--accent-secondary: oklch(0.63 0.14 68)    /* Gold (secondary) */
```

---

## Typography

### Font Families (Loaded via Google Fonts)

1. **Display Font:** `Space Grotesk` (400, 500, 600, 700)
   - Headings, volume titles, decorative text
   - Modern, geometric, editorial

2. **Body Font:** `Inter` (400, 500, 600, 700)
   - Body text, UI labels, regular content
   - Clean, neutral, highly readable

3. **Tertiary Font:** `Instrument Sans` (400, 500, 600, 700)
   - Accents, special emphasis
   - Geometric, flexible

### Typography Scale

| Element | Font | Size (desktop) | Size (mobile) | Weight | Line Height | Letter Spacing |
|---------|------|---|---|---|---|---|
| **H1** (Page Title) | Space Grotesk | 46–74px | 42–68px | 400 | 0.93 | -0.052em |
| **H2** (Section) | Space Grotesk | 22–28px | 20–24px | 400 | 1.0 | -0.025em |
| **H3** (Subsection) | Space Grotesk | 16–18px | 14–16px | 400 | 1.1 | -0.020em |
| **Body** | Inter | 13px | 12px | 400 | 1.5–1.6 | 0.005em |
| **Small** | Inter | 10–12px | 10px | 400 | 1.4 | 0.08em |
| **Label** (UI) | Inter | 8–9px | 8px | 500–600 | 1.2 | 0.1–0.15em |
| **Arabic** | Space Grotesk | 20–30px | 15–24px | 400 | 1.3 | 0.03em |

---

## Component Styling

### Buttons

**Primary Button (Crimson):**
```css
background: oklch(0.33 0.18 10);        /* Crimson */
color: oklch(0.90 0.025 76);            /* Parchment */
border: 1px solid oklch(0.42 0.22 10);  /* Darker crimson */
padding: 10px 16px;
border-radius: 2px;
font-family: Inter;
font-size: 11px;
font-weight: 600;
letter-spacing: 0.05em;

&:hover {
  background: oklch(0.38 0.20 10);      /* Darker crimson on hover */
  box-shadow: 0 0 12px oklch(0.33 0.18 10 / 40%);
}
```

**Secondary Button (Gold):**
```css
background: oklch(0.63 0.14 68);        /* Gold */
color: oklch(0.19 0.012 42);            /* Espresso text */
border: 1px solid oklch(0.72 0.16 72);  /* Lighter gold */
padding: 10px 16px;
border-radius: 2px;
font-family: Inter;
font-size: 11px;
font-weight: 600;

&:hover {
  background: oklch(0.72 0.16 72);
}
```

**Ghost Button (Transparent):**
```css
background: transparent;
color: oklch(0.63 0.14 68);             /* Gold text */
border: 1px solid oklch(0.42 0.015 55);  /* Light border */
padding: 8px 12px;
border-radius: 2px;

&:hover {
  border-color: oklch(0.63 0.14 68);
  background: oklch(0.63 0.14 68 / 8%);
}
```

### Cards / Surfaces

**Base Card:**
```css
background: oklch(0.14 0.007 50);       /* Medium surface */
border: 1px solid oklch(0.27 0.012 50); /* Dark border */
border-radius: 4px;
padding: 16px 20px;
box-shadow: 0 2px 8px oklch(0.03 0.004 44 / 40%);
```

**Elevated Card (Hover):**
```css
box-shadow: 0 8px 24px oklch(0.03 0.004 44 / 50%);
border-color: oklch(0.63 0.14 68 / 30%);  /* Slight gold tint on border */
```

### Borders & Dividers

```css
/* Light border (for subtle dividers) */
border: 1px solid oklch(0.27 0.012 50 / 25%);

/* Medium border (for card edges) */
border: 1px solid oklch(0.27 0.012 50);

/* Strong border (for active/focus) */
border: 2px solid oklch(0.33 0.18 10);   /* Crimson */
```

### Focus States

```css
outline: 1px solid oklch(0.63 0.14 68);  /* Gold outline */
outline-offset: 4px;
```

### Text Colors

```css
/* Primary text (headings, body) */
color: oklch(0.90 0.025 76);  /* Parchment */

/* Secondary text (helper text, timestamps) */
color: oklch(0.72 0.018 70);  /* Lighter gold */

/* Muted text (disabled, placeholder) */
color: oklch(0.55 0.014 65);  /* Gray-ish */

/* Accent text (active, highlighted) */
color: oklch(0.63 0.14 68);   /* Gold */
```

---

## Component Library

### Input Fields

```css
input, textarea {
  background: oklch(0.08 0.004 48);      /* Dark surface */
  color: oklch(0.90 0.025 76);           /* Parchment text */
  border: 1px solid oklch(0.27 0.012 50);
  padding: 10px 12px;
  border-radius: 2px;
  font-family: Inter;
  font-size: 13px;

  &::placeholder {
    color: oklch(0.55 0.014 65);         /* Muted */
  }

  &:focus {
    border-color: oklch(0.33 0.18 10);   /* Crimson focus */
    outline: 1px solid oklch(0.33 0.18 10);
  }
}
```

### Progress Bars

```css
/* Background */
background: oklch(0.19 0.012 42);       /* Espresso */

/* Filled section */
background: linear-gradient(90deg,
  oklch(0.33 0.18 10) 0%,              /* Crimson */
  oklch(0.63 0.14 68) 100%              /* Gold gradient */
);

/* Animate fill */
transition: width 300ms cubic-bezier(0.16, 0.76, 0.16, 1);
```

### Badges / Tags

```css
/* Primary badge */
background: oklch(0.33 0.18 10 / 20%);  /* Crimson tinted */
color: oklch(0.63 0.14 68);             /* Gold text */
border: 1px solid oklch(0.33 0.18 10 / 40%);
padding: 4px 8px;
border-radius: 2px;
font-size: 9px;
font-weight: 600;
letter-spacing: 0.08em;
```

---

## Dark Mode (Already in Effect)

All colors are designed for **dark mode** as the primary theme. The palette is:
- **Background:** Deep black with warm undertones (`#0D0D0D`)
- **Text:** Warm cream/parchment (`#EFE5D2`)
- **Accents:** Crimson (`#710912`) and Gold (`#C28D39`)

No additional light mode is needed.

---

## Spacing Scale

```
4px   — xs (small gaps, internal padding)
6px   — sm (component padding)
8px   — md (standard gap between elements)
12px  — lg (larger gaps)
16px  — xl (card padding, major sections)
20px  — 2xl (page padding, major spacing)
24px  — 3xl (large gaps, section breaks)
```

---

## Border Radius

```
0px   — sharp (most elements)
2px   — subtle (slight rounding)
4px   — standard (cards, buttons)
50%   — circle (icons, badges)
```

---

## Shadows

```css
/* Subtle shadow (hover states) */
box-shadow: 0 2px 8px oklch(0.03 0.004 44 / 40%);

/* Medium shadow (cards) */
box-shadow: 0 4px 16px oklch(0.03 0.004 44 / 45%);

/* Deep shadow (modals, overlays) */
box-shadow: 0 20px 50px oklch(0.03 0.004 44 / 55%);

/* Inset shadow (depth) */
box-shadow: inset 0 2px 4px oklch(0.90 0.025 76 / 5%);
```

---

## Transitions & Animations

```css
/* Fast transitions (hover states, small changes) */
transition: color 150ms ease, background 150ms ease;

/* Standard transitions (state changes) */
transition: all 300ms cubic-bezier(0.16, 0.76, 0.16, 1);

/* Slow transitions (page loads, major changes) */
transition: opacity 500ms ease, transform 500ms cubic-bezier(0.16, 0.76, 0.16, 1);
```

---

## Accessibility Guidelines

1. **Contrast:** All text meets WCAG AA standard (4.5:1 for normal text, 3:1 for large text)
2. **Focus States:** Always visible with 1px gold outline + 4px offset
3. **Color Alone:** Never rely on color alone to convey meaning; use icons, labels, or patterns
4. **Reduced Motion:** Respect `prefers-reduced-motion` media query; disable animations
5. **Font Sizes:** Minimum 10px for body text, 8px for labels (with 1.4+ line height)
6. **Line Height:** 1.5–1.6 for body text, 1.2–1.3 for headings

---

## Implementation Checklist

- [ ] Update `src/styles.css` with new color tokens (oklch values)
- [ ] Apply palette to StudyBoard2.tsx (crimson buttons, gold accents)
- [ ] Apply palette to AqidahView.tsx (card backgrounds, progress bars)
- [ ] Apply palette to GlobalDashboard.tsx (modal background, stats cards)
- [ ] Verify all text meets contrast requirements
- [ ] Test focus states on keyboard navigation
- [ ] Test on mobile (responsive font sizes)
- [ ] Test with `prefers-reduced-motion` enabled

---

**Version:** 3.0 (Editorial Aesthetic, Dark Mode, WCAG AA Compliant)  
**Last Updated:** 2024-12-17  
**Status:** Reference Document for Implementation
