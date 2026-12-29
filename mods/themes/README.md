# themes

Color themes for the Claude desktop and mobile apps, in one mod. Each theme covers light and dark mode.
The terminal draws no theme.

| Theme | Light mode | Dark mode | Accent |
| --- | --- | --- | --- |
| `catppuccin-frappe` | Latte | Frappé | any of 14 |
| `catppuccin-macchiato` | Latte | Macchiato | any of 14 |
| `catppuccin-mocha` (default) | Latte | Mocha | any of 14 |
| `vscode-2026` | Light 2026 | Dark 2026 | fixed: VS Code's blue |

## Install

```
/plugin marketplace add masterik/mk-toolkit
/plugin install themes@masterik
```

This mod replaces the `catppuccin` and `vscode` mods. If you have one of them, uninstall it, or two mods
set the theme:

```
/plugin uninstall catppuccin@masterik
/plugin uninstall vscode@masterik
```

Then pick your theme and accent again: the old settings do not carry over.

## Use

The config menu has *Theme* and *Accent* rows. The command does the same:

- `/themes vscode-2026` — theme
- `/themes blue` — accent (`default` is the theme's own: mauve for Catppuccin)
- `/themes catppuccin-frappe lavender` — both
- `/themes list` · `/themes reset` (back to the config menu's values)

The latest change wins, from the menu or the command.

## The themes

**Catppuccin**: soothing pastel [Catppuccin](https://catppuccin.com) colors, in the spirit of its VS Code
theme. The accent drives links, buttons, focus and code keywords. Strings are green, numbers peach, errors red,
warnings yellow; git added/removed/modified/merged use green/red/yellow/mauve, as in the VS Code port. The
conversation sits on the flavor's `base` (the VS Code editor color), drawn as the backdrop behind it; panels
and menus step up toward `surface0`, so they read lighter than the chat.
Palette: [catppuccin/palette](https://github.com/catppuccin/palette) (MIT).

**VS Code 2026**: VS Code's default 2026 colors. Errors are red, warnings amber, git added/removed/modified as
the 2026 themes' git decorations. Code blocks use GitHub Light / Dark, which the 2026 token colors are built
on. The conversation sits on the editor color (white, `#121314`), with the person's messages in the chat
request bubble's tint; side bar, panels and menus step up as in VS Code. Colors:
[microsoft/vscode](https://github.com/microsoft/vscode/tree/main/extensions/theme-defaults/themes)
`2026-light.json` / `2026-dark.json` (MIT).

## Add a theme

1. Add a file in `hooks/` that builds the look with `makeColors`.
2. Add the theme to `THEMES` in `hooks/themes.ts`.
3. Add its id to the `theme` options in `.claude-plugin/plugin.json`.
4. Add a row to the table above.
5. Run `just mods`: the tests check that every theme paints and has its option.
