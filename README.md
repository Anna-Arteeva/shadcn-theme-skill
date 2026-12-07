# ShadCN Theme Generator

A Claude skill that turns a legacy theme from any source into a current shadcn/ui theme, and writes a translation map between the old token names and the new ones.

## What it does

- **Takes tokens from anywhere** — pasted into the prompt, a file (JSON, CSS/SCSS, Markdown, Tailwind config, JS theme object), a screenshot, or Figma variables through the Figma MCP.
- **Renames them to what shadcn understands** — maps by role, with rules for Material, Bootstrap, Chakra, Radix Colors, numeric ramps, Tokens Studio / DTCG and older shadcn themes.
- **Fills the gaps** — derives missing variables from your palette and computes foreground colors for contrast.
- **Builds the dark theme** — uses your dark values where they exist and derives the rest.
- **Keeps what shadcn has no slot for** — status colors, extra brand colors, heading fonts, shadows become custom variables with Tailwind utilities.
- **Writes a translation layer** — `theme-map.md`, plus an optional `legacy-aliases.css`.

## Output

| File | Purpose |
|---|---|
| `globals.css` | `@theme inline`, `:root`, `.dark` in the current shadcn format (Tailwind v4, OKLCH). Written into the file your `components.json` points at; existing imports and rules are preserved. |
| `theme-map.md` | Every legacy token and what it became (mapped, custom, dropped), every generated value, and a reverse lookup from shadcn variable to legacy token. |
| `legacy-aliases.css` | Old CSS variable names defined as aliases of the new ones, so existing code keeps working while you migrate. Only for CSS-variable sources. |

## Installation

```bash
git clone https://github.com/Anna-Arteeva/shadcn-theme-skill.git ~/.claude/skills/shadcn-theme
```

## Usage

```
Migrate our old theme in src/styles/legacy-theme.css to shadcn.
```

```
Pull the color variables from this Figma file and build our shadcn theme: <figma link>
```

```
background #F7F5F0, text #1B1B1B, brand #2E5BFF, border #E2DFD6, font Söhne.
Generate a globals.css for shadcn.
```

Later, with the map in place:

```
Which shadcn variable replaced --brand-primary?
Rename the old variables in src/ to the shadcn ones.
The tokens changed — update the theme.
Give me the current theme back as our legacy tokens.
```

## What's included

- `SKILL.md` — the workflow
- `references/mapping.md` — what each shadcn variable is for, and how common token systems map to it
- `references/translation-layer.md` — the `theme-map.md` format and how to translate forward, backward and on update
- `assets/globals.template.css` — the current shadcn default theme
- `assets/theme-map.template.md` — the map skeleton
- `scripts/color.mjs` — zero-dependency Node helper: OKLCH conversion, contrast, foreground picking, theme validation

```bash
node scripts/color.mjs check app/globals.css
```

## Requirements

- Claude Code
- A shadcn/ui project on Tailwind v4
- Node 18+ for the color helper (optional but recommended)
- The Figma MCP server, only for reading tokens from Figma

## License

MIT

## Support

- **GitHub:** [Anna-Arteeva/shadcn-theme-skill](https://github.com/Anna-Arteeva/shadcn-theme-skill)
- **Issues:** [Report a bug or request a feature](https://github.com/Anna-Arteeva/shadcn-theme-skill/issues)

See [CHANGELOG.md](CHANGELOG.md) for release notes.
