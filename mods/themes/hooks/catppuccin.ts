import { FLAVORS, mix } from './catppuccin-palette'
import type { Accent, DarkFlavor, Palette } from './catppuccin-palette'
import type { Built } from './look'
import { makeColors } from './make-colors.js'

const [S1, S2, S3] = [0, 0.8, 0.9]

export const LABELS: Record<DarkFlavor, string> = { frappe: 'Frappé', macchiato: 'Macchiato', mocha: 'Mocha' }

/** The whole look for Latte (light) plus one dark flavor, in one accent. */
export function buildCatppuccin(flavor: DarkFlavor, accent: Accent): Built {
  const latte: Palette = FLAVORS.latte
  const dark: Palette = FLAVORS[flavor]

  const mode = (p: Palette, isDark: boolean) => ({
    gray: {
      anchors: isDark
        ? {
            // The conversation sits on `base`, as VS Code's editor does; the side panel and the
            // composer strip (`surface-1`) sit on it too, so the chat column is one color; panels and menus
            // step up toward `surface0` so they read lighter than the chat.
            'surface-0': p.base,
            'surface-1': mix(p.base, p.surface0, S1),
            'surface-2': mix(p.base, p.surface0, S2),
            'surface-3': mix(p.base, p.surface0, S3),
            'text-primary': p.text,
            'text-secondary': p.subtext1,
            'text-muted': p.subtext0,
          }
        : {
            // Light mode wants cards lighter than the page: `base` page, cards toward white.
            'surface-0': p.base,
            'surface-1': mix(p.base, '#ffffff', 0.4),
            'surface-2': mix(p.base, '#ffffff', 0.7),
            'surface-3': mix(p.base, '#ffffff', 0.7),
            'text-primary': p.text,
            'text-secondary': p.subtext1,
            'text-muted': p.subtext0,
          },
    },
    // As the VS Code port colors code: keywords mauve-ish accent, strings green, numbers peach.
    // Dark warning fills one stop deeper than stock, so text reads on Frappé's comment highlight.
    roles: { accent: p[accent], danger: p.red, success: p.green, warning: isDark ? { seed: p.yellow, fillShade: 300 } : p.yellow, pro: p.peach },
    git: {
      added: p.green,
      removed: p.red,
      modified: p.yellow,
      merged: p.mauve,
      closed: p.red,
      conflicting: p.peach,
      draft: p.overlay2,
    },
  })

  const { theme, problems } = makeColors({
    label: `Catppuccin Latte / ${LABELS[flavor]} (${accent})`,
    id: `catppuccin-${flavor}-${accent}`,
    light: mode(latte, false),
    dark: mode(dark, true),
    codeTheme: { light: 'catppuccin-latte', dark: `catppuccin-${flavor}` },
  })

  // The person's bubble: Catppuccin `surface0`, as VS Code draws selections and widgets.
  const inputs = theme.inputs as Record<'light' | 'dark', Record<string, string> | undefined>
  if (inputs.light) {
    inputs.light['bg-user-message'] = latte.surface0
    inputs.light['text-user-message'] = latte.text
  }
  if (inputs.dark) {
    inputs.dark['bg-user-message'] = dark.surface0
    inputs.dark['text-user-message'] = dark.text
  }

  // The ground behind the conversation is the page color (`base` dark, Latte `base` light), so the
  // chat column reads as the darkest surface and the frosted panels over it as lighter.
  return { look: { colors: theme, backdrop: { color: 'surface-0' } }, problems }
}
