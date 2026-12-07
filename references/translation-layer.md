# The translation layer

`theme-map.md` is the record of how a legacy theme became a shadcn theme. It serves three readers:

- a **person** asking "what happened to `--brand-primary`?" or "where did this gray come from?";
- an **agent** renaming variables across a codebase, in either direction;
- **this skill on a later run**, when the legacy tokens change and the theme has to be updated without reshuffling earlier decisions.

Start from `assets/theme-map.template.md`. Keep the section headings and table columns exactly as they are there — tools and later runs find rows by them.

## Sections

**Mapped tokens** — one row per legacy token → shadcn variable link. A legacy token that feeds three variables gets three rows; three legacy tokens merged into one variable get three rows.

| Column | Content |
|---|---|
| Legacy token | The name exactly as it appears in the source, in backticks: `--brand-primary`, `$brand-primary`, `color.brand.500`, `Color/Brand/Primary`. Searching the old codebase or Figma file for this string must find it. |
| Light value | Original value as written in the source. For an alias, give both: `{core.gray.0}` = `#FFFFFF`. |
| Dark value | The source's dark value, or `—` if it had none (the dark value is then listed under Generated values). When the dark value lives in a differently named token (`dark.action.primary`, a Figma mode, a `-dark` suffix), add that name: `#6F8CFF` (`dark.action.primary`). A light/dark pair of the same role is one row, not a merge. |
| shadcn variable | `--primary` |
| Utility | The Tailwind class stem: `primary` (as in `bg-primary`, `text-primary`), `rounded-lg`, `font-sans`. |
| Relation | One of the values below. |
| Notes | Anything a reader needs: why this choice, `low confidence`, contrast caveats. |

Relation values:

- `exact` — one legacy token, one shadcn variable, same value. Fully reversible.
- `split` — this legacy token also feeds other variables, unchanged. Reversible (every target goes back to the same legacy token). Any variable whose value is copied as-is from a legacy token is a `split` row — `--ring` taking the primary color, `--card` taking the background — not a generated value.
- `merged` — other legacy tokens map to this same variable. Going back is ambiguous; mark the row that should win with `canonical` in Notes.
- `adjusted` — mapped, but the color or size itself was changed (for contrast or gamut). State the original and the reason in Notes. Rewriting the same value in another notation (hex → oklch, px → rem) is not an adjustment.

**Custom tokens** — legacy tokens kept under their own variable: legacy token, light value, dark value, new variable, utility, notes.

**Generated values** — values with no legacy source, computed or taken from the template: variable, light value, dark value, and how each was produced (`template default`, `shade of --border`, `fg of --warning`). Write `—` in the column of a mode that did come from the legacy theme. This section is what tells a designer which values still need their eye.

**Dropped tokens** — legacy tokens that did not become a variable, each with a reason. Primitives that were only alias targets go here with the reason `primitive; value carried by <semantic token>`.

**Reverse lookup** — one row per shadcn and custom variable, giving the legacy token to use when translating back, and the dark-mode token when that has a different name. For `merged` variables this is the `canonical` one; where a mode was generated write `—` (no legacy equivalent).

## legacy-aliases.css

When the legacy theme is CSS custom properties that existing code references, write aliases so the old names resolve to the new theme:

```css
/* Legacy names → shadcn theme. Import after globals.css. Remove once nothing references these names. */
:root,
.dark {
  --brand-primary: var(--primary);
  --text-muted: var(--muted-foreground);
  --surface-raised: var(--card);
}
```

- Use the `:root, .dark` selector so aliases re-resolve wherever the dark class is applied.
- Alias every mapped and custom token whose legacy name differs from the new one. For `merged` tokens, every legacy name gets an alias to the shared variable. For `split` tokens, point the alias at the variable for the token's main role (a text color → `--foreground`, not `--card-foreground`) and mark that row `alias target` in Notes.
- Tokens that live only in `@theme inline` (fonts, custom radii, shadows) are emitted by Tailwind only when a utility uses them, so `var(--font-heading)` may be undefined. Give those aliases the literal value instead of a `var()` reference.
- Dropped tokens that code may still reference (a header height, a z-index) are not part of the theme, but deleting the legacy file would break their users. Carry them over verbatim in a second block of the alias file, under a comment saying they are not theme tokens, and say so in the Dropped table.
- For `adjusted` tokens the alias gives the new value; that is the point, but say so in the map.
- Skip legacy names that fall in Tailwind's theme namespaces (`--color-*`, `--font-*`, `--radius-*`, `--shadow-*`, `--spacing*`, `--text-*`, `--breakpoint-*`) unless the alias would be identical to what `@theme inline` already defines. A legacy `--color-primary` is fine (it is the binding Tailwind generates anyway); a legacy `--color-brand` that should now mean `--primary` would add a `brand` color utility behind the theme's back — list those in the map as needing a rename in code instead.
- SCSS / JS / Figma sources get no alias file; the map alone is their translation layer.

## Using the map

**Forward — move code from legacy names to shadcn.** For each row in Mapped and Custom tokens, replace references to the legacy token with the shadcn form. In CSS: `var(--brand-primary)` → `var(--primary)`. In markup, prefer utilities: an inline `style={{ color: "var(--text-muted)" }}` or a class built on the old variable becomes `text-muted-foreground`. Work one token at a time and search for the exact legacy string. `split` rows need a look at each call site: a legacy `--border-color` used on an `<input>` becomes `--input`, elsewhere `--border`. When no references remain, delete `legacy-aliases.css`.

**Backward — express the shadcn theme in legacy terms.** Used to roll a migration back, to hand values to a team still on the legacy system, or to push changes back to Figma or a tokens file. Use the Reverse lookup section: each variable gives one legacy token; take the *current* value from `globals.css`, converting it back to the legacy format (`color.mjs to-hex` for sources that used hex). Generated variables have no legacy token — offer to add them to the legacy system as new tokens rather than dropping them. Renaming code backward is the forward procedure in reverse, using the same lookup.

**Update — the legacy tokens changed.** Read the existing map first. For each incoming token already in the map, keep its mapping and update only the value. New tokens go through the normal mapping rules. Tokens that disappeared from the source are moved to Dropped with the date, and their variable falls back to a generated value. Regenerate derived values (foregrounds, dark variants) only for variables whose inputs changed. Then update the header's source and date.

**Lookup — a question about one token.** Answer from the map; do not re-derive.

## Keeping it honest

The map is only useful if it matches the CSS. Whenever `globals.css` is changed through this skill, update the map in the same turn. Every legacy token from the input appears in exactly one of Mapped, Custom or Dropped; every variable in `:root` and every custom entry in `@theme inline` appears in Reverse lookup. Keep one row per variable in every table, even when several rows say the same thing — rows are found by variable name.
