# Theme map: <legacy theme name> → shadcn

- **Source**: <file path, Figma file + collection, or "pasted in chat">
- **Generated**: <YYYY-MM-DD>
- **Theme file**: <path to globals.css>
- **Alias file**: <path to legacy-aliases.css, or "none">
- **Target**: shadcn/ui on Tailwind v4, OKLCH colors

How to use this file: look up a legacy token in *Mapped tokens* or *Custom tokens* to find its new variable; look up a shadcn variable in *Reverse lookup* to find the legacy token it came from. *Generated values* lists everything that did not come from the legacy theme.

## Mapped tokens

| Legacy token | Light value | Dark value | shadcn variable | Utility | Relation | Notes |
|---|---|---|---|---|---|---|
| `<legacy name>` | `<value>` | `<value>` (`<dark token name, if different>`) or — | `--<variable>` | `<utility stem>` | exact / split / merged / adjusted | |

## Custom tokens

| Legacy token | Light value | Dark value | New variable | Utility | Notes |
|---|---|---|---|---|---|
| `<legacy name>` | `<value>` | `<value>` or — | `--<variable>` | `<utility stem>` | |

## Generated values

| Variable | Light | Dark | How it was produced |
|---|---|---|---|
| `--<variable>` | `<value>` or — | `<value>` or — | template default / shade of `--<variable>` / fg of `--<variable>` |

## Dropped tokens

| Legacy token | Legacy value | Reason |
|---|---|---|
| `<legacy name>` | `<value>` | |

## Reverse lookup

| Variable | Legacy token | Dark-mode token (if different) |
|---|---|---|
| `--<variable>` | `<legacy name>` or — | `<legacy name>` or — |
