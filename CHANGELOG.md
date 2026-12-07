# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-07

### Added
- Input from files (JSON, CSS/SCSS, Markdown, Tailwind config, JS theme objects) and from Figma variables through the Figma MCP, in addition to pasted tokens
- Translation layer: `theme-map.md` records every legacy token, the shadcn variable it became, generated values, dropped tokens and a reverse lookup; optional `legacy-aliases.css` keeps old variable names working during a migration
- `references/mapping.md`: role definitions for every shadcn variable and mappings for Material, Bootstrap, Chakra, Radix Colors, numeric ramps, Tokens Studio / DTCG, Tailwind v3 and older shadcn themes
- `scripts/color.mjs`: OKLCH conversion, contrast, foreground picking, and a `check` command that validates a generated theme
- Uses dark values from the source when present; derives the rest while keeping the legacy neutrals' tint
- Writes into the project's CSS file (from `components.json`), preserving imports and other rules

### Changed
- Template updated to the current shadcn default: OKLCH colors, `@theme inline` before `:root`, multiplicative radius scale up to `--radius-4xl`, `tw-animate-css` and `shadcn/tailwind.css` imports, `@custom-variant dark`, `@layer base`
- Foreground colors are computed for contrast instead of assumed white
- Output is files plus a short summary, instead of a single code block (a code block is still used when there is no project)

### Removed
- `--destructive-foreground` (no longer part of shadcn; kept as a custom token only when the source defines one)
- Shadow, tracking and spacing variables from the default output, and automatic brand-tinted shadows; shadows are emitted only when the source has shadow tokens

## [1.0.0] - 2026-05-10

### Added
- Initial release
- Full ShadCN/Tailwind v4 support
- Light-mode and dark-mode variants
- Shadow tinting with brand primary color
- Provenance comment tracking (preserves original token names and descriptions)
- Flexible token input (JSON, Markdown tables, hex lists, natural language)
- Automatic token → ShadCN semantic mapping
- Dark-mode primary lightening for readability
- Complete SKILL.md with mapping rules, examples, and workflow
- Bundled ShadCN Tailwind v4 default template asset
