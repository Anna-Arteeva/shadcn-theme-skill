---
name: shadcn-theme
description: >
  Convert any existing theme or set of design tokens into a current shadcn/ui
  (Tailwind v4, OKLCH) theme: a globals.css with @theme inline, :root and .dark,
  plus a theme-map.md translation layer that maps every legacy token to its
  shadcn variable and back. Accepts tokens pasted into the prompt, a dropped or
  referenced file (JSON, CSS/SCSS, Markdown, Tailwind config, Tokens Studio /
  DTCG), a screenshot of a palette, or variables fetched from Figma through the
  Figma MCP. Renames legacy variables to shadcn's names, fills the gaps,
  generates a dark theme, and keeps tokens that have no shadcn equivalent as
  custom variables. Use it whenever the user has a color system, brand palette,
  legacy theme or Figma variables and wants them working in shadcn or Tailwind,
  even if they never say "shadcn": "turn these brand colors into a theme",
  "generate globals.css from these tokens", "migrate our old theme to shadcn",
  "pull the variables from this Figma file into our theme", "which shadcn
  variable replaced --brand-primary?", or "update the theme, the tokens
  changed". Also use it to translate between legacy and shadcn names later,
  using an existing theme-map.md.
---

# shadcn-theme

Turn a legacy theme from any source into a theme shadcn/ui understands, and leave behind a map that lets people and agents move between the old names and the new ones.

## What you produce

| File | Purpose |
|---|---|
| `globals.css` | The shadcn theme: `@theme inline`, `:root`, `.dark`. Structure follows `assets/globals.template.css`. |
| `theme-map.md` | The translation layer. Every legacy token, where it went, and how to get back. Format in `references/translation-layer.md`. |
| `legacy-aliases.css` | Optional. Old variable names defined as aliases of the new ones, so existing code keeps working during a migration. Write it only when the legacy source is CSS custom properties that code already references. |

**Where they go.** In a project, read `components.json` and write the theme to the file named by `tailwind.css` (commonly `app/globals.css` or `src/styles/globals.css`); put `theme-map.md` and `legacy-aliases.css` beside it. If that CSS file already exists, replace only the `@theme inline`, `:root` and `.dark` blocks and leave everything else (imports, `@layer` rules, other at-rules) exactly as it is — the project's import header reflects what it has installed. If the project has no such file yet, start from the template and keep only the `@import` lines whose packages are in `package.json` (`tw-animate-css`, `shadcn`), telling the user what you left out. Leave the legacy source file in place; removing it is the user's call once nothing references it. With no project (plain chat), return the CSS in one `css` code block followed by the map in a `markdown` block.

Finish with a short summary: files written, how many legacy tokens were mapped, kept as custom and dropped, how many variables were generated, and any mapping you were unsure about. Do not paste the whole file back into chat when you wrote it to disk.

## Workflow

### 1. Get the tokens

Take them from wherever the user put them:

- **Pasted in the prompt** — any shape: JSON, CSS, a table, a loose list, prose.
- **A file** — dropped into the conversation or named by path. Read it in full. Typical: `.json` (Tokens Studio, W3C DTCG, Style Dictionary), `.css` / `.scss` / `.less` (custom properties or `$variables`), `.md` (brand guide tables), `tailwind.config.{js,ts}` (v3 `theme.extend`), `.ts` / `.js` theme objects (MUI, Chakra, styled-components). If the user points at a folder or says "our current theme", search the project for the token source rather than asking.
- **Figma** — when the user gives a Figma link or says the tokens are in Figma, use the Figma MCP. Follow that server's own instructions for sessions and skills, then read the variables: `get_variable_defs` returns the variables a node uses; for whole collections with every mode (light/dark), read the local variable collections through `use_figma`. Keep collection, mode, variable name and description. If the Figma tools are not available, say so and ask for an export or a paste instead.
- **A screenshot** — read the swatches and labels; mark every value read this way as low confidence in the map, because colors sampled from an image are approximate.

Before mapping, normalize the input into a flat list of tokens, each with: original name (full path, e.g. `color.brand.500`), value, mode (light / dark / none), description, and whether it is an alias of another token. Resolve aliases (`{color.brand.500}`, `var(--x)`, `$x`) to concrete values but remember the chain — a semantic token that points at a primitive tells you what the primitive is *for*.

Detect dark values the source already has: a `.dark` or `[data-theme="dark"]` block, `@media (prefers-color-scheme: dark)`, Figma modes, token sets or files named dark / night, `-dark` suffixed names.

### 2. Map legacy tokens to shadcn variables

Read `references/mapping.md`. It lists the shadcn variables, what each one is used for, the legacy names that usually correspond to them across common systems (Material, Bootstrap, Chakra, Radix scales, numeric ramps, older shadcn), and how to choose when the names are ambiguous.

Map by **role, not by name**. A token called `secondary` in a legacy system is often a second brand color, which in shadcn is a custom token or `--accent`; shadcn's `--secondary` is a quiet neutral fill. Getting this wrong repaints every secondary button, so check what the legacy token was actually used for.

Each legacy token ends up in exactly one of these groups, and the map records which:

- **mapped** — it becomes a shadcn variable (possibly several, e.g. border color → `--border` and `--input`).
- **custom** — it has no shadcn equivalent. Keep it as its own variable (see step 4).
- **dropped** — it does not become a variable of its own: tokens with no place in a CSS theme (breakpoints, z-index, component measurements), and primitives whose value already reached the theme through a semantic token that aliases them. List it with the reason; never drop silently.

Primitives that nothing references: keep standalone colors as custom tokens (a color someone defined is probably used somewhere); drop whole numeric ramps unless the user wants the primitives available as utilities.

When a mapping is a judgment call, make the call, flag it as low confidence in the map and mention it in your summary. Ask the user only when a wrong guess would be expensive to undo — for example two plausible candidates for `--primary`.

### 3. Fill the gaps

Every variable in the template must have a value in `:root` and in `.dark`. For those the legacy theme did not provide, derive from what it did provide before falling back to the template default, so the result looks like one theme rather than a brand color on a stock gray page. These rules are for light mode; step 5 covers dark.

- **Text on neutral surfaces** (`--card-foreground`, `--popover-foreground`, `--sidebar-foreground`, `--secondary-foreground`, `--accent-foreground`, `--sidebar-accent-foreground`): use `--foreground`.
- **Text on colored fills** (`--primary-foreground`, `--sidebar-primary-foreground`, foregrounds of custom status and brand tokens): run `scripts/color.mjs fg <fill>` and use the value it prints. Do not eyeball contrast.
- **Surfaces**: `--card` and `--popover` follow `--background` unless the source has an elevated surface. `--sidebar` follows `--background`, or the source's subtle surface if it has one.
- **Quiet fills** (`--secondary`, `--muted`, `--accent`): if the legacy neutrals are tinted, keep the tint — `color.mjs shade <legacy border or subtle neutral> 0.97` gives the template's lightness with the legacy hue and chroma. Otherwise use the template values.
- **`--muted-foreground`**: legacy secondary-text color; if only one mode has it, `shade` it to the template's lightness for the other mode (0.556 light, 0.708 dark).
- **`--ring`, `--sidebar-primary`, `--sidebar-ring`**: follow `--primary`. The sidebar group mirrors its non-sidebar counterpart unless the source styles navigation separately.
- **`--destructive`**: legacy error / danger color if present, else the template value.
- **`--chart-1`…`--chart-5`**: the legacy data-visualization palette if there is one, else the template values. Do not invent chart colors from the brand color.

### 4. Keep custom tokens

Anything that carries meaning but has no shadcn slot stays, under a kebab-case name close to the original: status colors (`--success`, `--warning`, `--info`, each with a `-foreground` partner), extra brand colors (`--brand-coral`), elevated surfaces, primitive ramps the user wants available (`--brand-500`), heading fonts, shadows, extra radii.

Declare each one in `:root`, give it a `.dark` value if it is mode-dependent, and bind it in `@theme inline` under the right namespace so Tailwind generates utilities — this is shadcn's documented way of adding tokens:

```css
:root   { --warning: oklch(0.84 0.16 84); --warning-foreground: oklch(0.28 0.07 46); }
.dark   { --warning: oklch(0.41 0.11 46); --warning-foreground: oklch(0.99 0.02 95); }
@theme inline {
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
}
```

That pattern is for colors, where the `:root` name and the `--color-*` binding differ. Fonts, radii and shadows already carry their namespace in the name, so declaring them in `:root` would mean binding a variable to itself. Write those values once, directly in `@theme inline`:

```css
@theme inline {
  --font-heading: "Fraunces", Georgia, serif;
  --radius-pill: 999px;
  --shadow-card: 0 2px 8px oklch(0.245 0.009 75.2 / 8%);
}
```

Put custom tokens after the standard ones in each block, under a `/* custom */` comment. Give every custom color that is used as a fill a `-foreground` partner; hover and active variants share their base token's foreground.

### 5. Build the dark theme

Use dark values from the source wherever they exist, and derive only what is missing. When deriving:

- **Neutral surfaces and text**: use the template's dark lightness values for each variable (background 0.145, card / popover / sidebar 0.205, quiet fills 0.269, text 0.985), carrying over the hue (and a little chroma, at most 0.02) of the legacy neutrals so a warm-gray brand stays warm in the dark.
- **`--border` / `--input`**: keep the template's translucent white values; they sit correctly on any dark surface.
- **`--primary`**: keep the brand color if it is still clearly visible on the dark background (contrast of at least 3:1, check with `contrast`). If it is too dark, raise its lightness with `shade <color> 0.7` (same hue, chroma clamped to gamut). Then recompute `--primary-foreground` with `fg`.
- **`--destructive` and custom tokens**: derive by role — surfaces go dark, text goes light, brand and status fills follow the `--primary` rule — and recompute their foregrounds. A hover or active variant moves with its base: apply the same lightness difference it had from the base in light mode, rather than treating it as an independent color.

A legacy value kept unchanged in dark mode is still a legacy value: give it its provenance comment and write `same as light` in the map's Dark value column. Record every value you computed in the map as generated, so a designer can see which values came from them and which came from you.

### 6. Fonts, radius, shadows

- **Fonts**: only emit font variables when the source provides fonts. Write the stack directly in `@theme inline` (`--font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;`), keeping the legacy stack as given and adding a generic family at the end if it has none. If the project loads fonts through `next/font` variables, reference the variable instead (`--font-sans: var(--font-inter);`). A heading or display font becomes `--font-heading`.
- **Radius**: `--radius` is the base, and shadcn derives the scale by multiplication (`sm` ×0.6, `md` ×0.8, `lg` ×1, `xl` ×1.4 …). Set `--radius` to the legacy radius used for cards and larger controls; when the source has a single radius, that is `--radius` whatever it is called. Convert px to rem (÷16). If the legacy system has its own explicit scale that these multipliers would distort, write the legacy values into the matching `--radius-*` lines in `@theme inline` and say so in the map.
- **Shadows**: shadcn's default theme defines none; Tailwind's built-in scale applies. Only when the source has shadow tokens, add them as custom tokens bound to `--shadow-*`. Leave them out otherwise.

### 7. Write and validate

1. Assemble `globals.css` in the template's order. For a new file (or chat output) include the template's import header and `@layer base` block. Values may be written in whatever format the source used at this point.
2. Normalize colors: `node <skill-dir>/scripts/color.mjs convert <file>` (`<skill-dir>` is the directory this SKILL.md is in) rewrites every hex / rgb / hsl literal as `oklch()`, including colors inside shadow values, leaving comments alone (so provenance comments keep the original values).
3. Validate: `node <skill-dir>/scripts/color.mjs check <file>`. Fix every ERROR (missing variable, unbound reference). For each WARN about contrast below 4.5:1, either fix the generated foreground or — if both colors came from the legacy theme — keep them and note the pair in the map; the user's brand decisions are theirs to change. The stock shadcn theme itself produces one such warning (`--muted-foreground` on `--muted`), which is fine to leave. Mention any `note` about a fill under 3:1 against the background in your summary.
4. Write `theme-map.md` from `assets/theme-map.template.md`, following `references/translation-layer.md`. Write `legacy-aliases.css` if it applies.

If Node is not available, do the conversion by hand as carefully as you can, keep the original hex values in the provenance comments, and say in the summary that the values were not machine-checked.

## Rules for the CSS

- **Names**: kebab-case. Use shadcn's names for everything that maps; never rename a shadcn variable to match the legacy system.
- **Color format**: `oklch()`, as shadcn ships today. Older projects whose components expect bare HSL channels (`--primary: 222 47% 11%` used as `hsl(var(--primary))`) are Tailwind v3 setups — tell the user the output targets Tailwind v4 rather than emitting the old format.
- **No `--destructive-foreground`** by default; current shadcn no longer defines it. If the legacy theme has an explicit on-danger color, keep it as a custom token.
- **Legacy shadcn input**: bare HSL channels get wrapped (`hsl(222 47% 11%)`) before conversion; `--radius` carries over.
- **Comments**: a provenance comment on each value that came from the source — `/* legacy: color.brand.500 (#ff5722) — main action color */` — with the description dropped if there is none. For an aliased token show the chain: `/* legacy: light.bg.page → core.gray.0 (#ffffff) */`. Values you generated get no comment; the map explains them. Nothing else needs commenting.
- **Color math**: `color.mjs` also has `to-oklch`, `to-hex` (for translating back to a legacy format), `contrast` and `mix`. Use it for every conversion and comparison.

## Translating later

When `theme-map.md` already exists and the user asks to rename variables in code, find what an old token became, export the theme back to the legacy format, or update the theme because tokens changed, read `references/translation-layer.md` and work from the map. Treat the map as the record of decisions: on a re-run, keep existing mappings stable and change only what the new input changes.
