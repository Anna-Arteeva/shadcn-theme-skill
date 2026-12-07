# Mapping legacy tokens to shadcn variables

## What each shadcn variable is for

Map by what a token *does* in the interface. This table is the definition of each role.

| shadcn variable | Used for | Legacy names that usually mean this |
|---|---|---|
| `--background` | Page background | bg, background, surface, canvas, body-bg, page, base, app-bg |
| `--foreground` | Default text on the page | text, text-primary, fg, ink, body-color, on-surface, on-background, content |
| `--card` / `--card-foreground` | Raised containers | surface-raised, surface-1, elevated, paper, panel, container |
| `--popover` / `--popover-foreground` | Menus, dropdowns, tooltips | overlay, surface-overlay, menu-bg, dropdown-bg, elevation-2 |
| `--primary` / `--primary-foreground` | Main action: filled buttons, selected states, links in some themes | brand, primary, action, accent (in systems with only one brand color), interactive, cta, main; on-primary, primary-contrast, text-on-brand |
| `--secondary` / `--secondary-foreground` | Quiet neutral button fill | neutral-subtle, bg-subtle, button-secondary-bg, surface-variant, gray-100 |
| `--muted` / `--muted-foreground` | Subdued fill; secondary text | bg-muted, surface-subtle, disabled-bg; text-secondary, text-muted, text-subtle, fg-muted, caption, placeholder, on-surface-variant |
| `--accent` / `--accent-foreground` | Hover and highlighted-item background (menus, ghost buttons) | hover-bg, bg-hover, highlight, selected-bg, state-hover |
| `--destructive` | Destructive actions and errors | error, danger, negative, critical, red, alert |
| `--border` | Dividers and outlines | border, divider, outline, stroke, separator, line, hairline |
| `--input` | Border of form fields | input-border, field-border, control-border (else same as border) |
| `--ring` | Focus ring | focus, focus-ring, outline-focus (else same as primary) |
| `--chart-1`…`--chart-5` | Data series colors | data-viz, chart, series, categorical |
| `--sidebar*` | App sidebar: surface, text, active item (`-primary`), hover (`-accent`), border, ring | nav-bg, sidebar-bg, nav-text, nav-active, nav-hover |
| `--radius` | Base corner radius (= `rounded-lg`) | radius, border-radius, corner, rounding, shape |

Two names cause most mistakes:

- **`secondary`**. In shadcn it is a quiet neutral fill. In Material, Bootstrap and most brand guides it is a *second brand color*. A legacy `secondary` that is a saturated hue becomes a custom token (`--brand-secondary`) — or `--accent` if the user wants it visible in hover states — and shadcn's `--secondary` gets a neutral. A legacy `secondary` that is a light gray maps straight across.
- **`accent`**. In shadcn it is the hover background, usually a near-neutral. A legacy `accent` that is a vivid highlight color belongs in a custom token (`--brand-accent`), unless the legacy theme has no separate primary, in which case it *is* `--primary`.

## Choosing when names don't decide it

1. **Follow aliases.** If `button.primary.background` points at `blue.600`, then `blue.600` is `--primary`, whatever it is called.
2. **Look at usage.** In a project, search for where the token is referenced. A color used on `body` is the background; one used in `:focus` rules is the ring.
3. **Use the values.** The lightest neutral is the background and the darkest is the foreground (reversed for a dark-first theme). The most saturated color that appears on buttons or links is primary. A mid-gray used for text is `--muted-foreground`. A light gray used for 1px lines is `--border`.
4. **Prefer semantic over primitive.** When the source has both a ramp (`blue-50`…`blue-900`) and semantic tokens (`color-action`), map the semantic layer and keep the ramp only if the user wants the primitives available.

## Common source systems

**Numeric ramps (50–950, Tailwind-style).** With only ramps and no semantic layer: brand `500` or `600` → `--primary` (pick the one that gives white text 4.5:1); neutral `50`/white → `--background`; neutral `100` → `--secondary`, `--muted`, `--accent`; neutral `200` → `--border`, `--input`; neutral `500` → `--muted-foreground`; neutral `900`/`950` → `--foreground`; red `600` → `--destructive`. Dark mode mirrors the ramp (`950` background, `50` foreground, `800` fills).

**Radix Colors (12 steps).** 1 → `--background`; 2 → `--card`/`--sidebar`; 3 → `--secondary`/`--muted`; 4 → `--accent`; 6 → `--border`; 7 → `--input`; 8 → `--ring` (or brand 8); 9 → `--primary` (brand scale); 11 → `--muted-foreground`; 12 → `--foreground`. Radix ships matching dark scales — use them for `.dark` instead of deriving.

**Material Design (M2/M3).** `primary` → `--primary`; `on-primary` → `--primary-foreground`; `surface`/`background` → `--background`; `on-surface` → `--foreground`; `surface-container` → `--card`; `surface-container-high` → `--popover`; `surface-variant` → `--muted`; `on-surface-variant` → `--muted-foreground`; `outline-variant` → `--border`; `outline` → `--input`; `error` → `--destructive`; `on-error` → custom `--destructive-foreground`. `secondary`, `tertiary` and the `*-container` roles → custom tokens.

**Bootstrap.** `--bs-body-bg` → `--background`; `--bs-body-color` → `--foreground`; `--bs-primary` → `--primary`; `--bs-secondary-bg` / `--bs-tertiary-bg` → `--secondary` / `--muted`; `--bs-secondary-color` → `--muted-foreground`; `--bs-border-color` → `--border`; `--bs-danger` → `--destructive`; `--bs-border-radius` → `--radius`; `--bs-success`, `--bs-warning`, `--bs-info` → custom status tokens. `--bs-secondary` (the gray button color) → custom.

**Chakra / Panda semantic tokens.** `bg` → `--background`; `fg` → `--foreground`; `bg.subtle` → `--secondary`; `bg.muted` → `--muted`; `bg.emphasized` → `--accent`; `bg.panel` → `--card`; `fg.muted` → `--muted-foreground`; `border` → `--border`; `colorPalette.solid` → `--primary`; `colorPalette.contrast` → `--primary-foreground`; `colorPalette.focusRing` → `--ring`; `fg.error` / `red.solid` → `--destructive`. Values written as `{ base, _dark }` give you both modes.

**Tokens Studio / W3C DTCG JSON.** Tokens are objects with `$value` (or `value`), `$type`, `$description`. Aliases look like `{color.brand.500}`. Sets or top-level groups named `light` / `dark` / `global` / `core` / `semantic` are themes and layers, not part of the token name's meaning — but keep them in the recorded legacy name so the map can point back to the exact token.

**Tailwind v3 config.** `theme.extend.colors` → colors (nested keys join with `-`); `fontFamily` → fonts; `borderRadius` → radius; `boxShadow` → shadows. Colors named after shadcn slots that point at `hsl(var(--x))` mean the real values live in a CSS file — read that too.

**Older shadcn (Tailwind v3, HSL channels).** Same variable names, values like `222.2 47.4% 11.2%`. Wrap in `hsl()`, convert, drop `--destructive-foreground`, add the sidebar and chart groups if absent. The map is mostly `exact`.

**SCSS / Less variables, JS theme objects.** `$brand-primary`, `@brand-primary`, `theme.palette.primary.main`: record the name as written (including the `$` or the dotted path) so a search for it in the old codebase finds it.

**Figma variables.** Names use `/` as a group separator (`Color/Brand/Primary`). Record the full path and the collection. Modes named Light / Dark give both themes. Variables scoped to spacing, sizing or strings are usually `dropped` unless the user asks for them.

## Status and extra brand colors

`success`, `warning`, `info` (and Material's `tertiary`, Bootstrap's `light`/`dark`) have no shadcn slot. Keep each as a custom token with a foreground partner, computing the partner with `color.mjs fg` when the source does not supply one. If the source provides subtle variants (`success-subtle`, `warning-bg`), keep those too under their own names rather than folding them into the main token.

## One legacy token, several roles — and the reverse

- **Split**: one legacy value feeding several shadcn variables (border → `--border`, `--input`, `--sidebar-border`). Record every target.
- **Merged**: several legacy tokens with the same role collapsing into one variable (`text-primary` and `heading-color` → `--foreground`). If their values differ, the one used more widely wins and the other becomes a custom token; do not silently discard a distinct value.

Both relations matter for the translation layer, because they are the cases where going back is not automatic.
