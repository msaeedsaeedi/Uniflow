import { cva, type VariantProps } from "class-variance-authority"

/*
 * Buttons are keys on the board (materials.css, docs ch. 5):
 *
 * - `primary`: the amber key, for the one action a view is about (Hick: one obvious choice).
 *   Never two on the same view.
 * - `secondary`: a lit neutral key, for every other action.
 * - `ghost`: no key until hovered, for toolbars and navigation.
 * - `danger`: a neutral key with red text, so a destructive action is visible without
 *   competing with the primary one.
 * - `link`: underlined text.
 *
 * `default`, `outline` and `destructive` are the earlier names of primary, secondary and
 * danger; existing call sites keep working and move over screen by screen (#58).
 *
 * States, in the order `controlState` resolves them:
 * - `disabled` (a business rule): flat and quiet, never the faded amber key.
 * - pending (`aria-busy`): keeps its look; NetworkButton swaps the label for a spinner in place,
 *   so the button keeps its width.
 * - offline (`data-offline="blocked"`, #161): full shape, muted, dashed edge.
 *
 * Height comes from the shared control heights: compact for a mouse, at least 44 px on touch.
 */

const primary = "material-primary relative isolate overflow-hidden"
const secondary = "material-key border-border-strong hover:border-input"
const danger = "material-key border-border-strong text-destructive hover:border-input hover:text-destructive"

export const buttonVariants = cva(
  [
    "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding type-key text-sm whitespace-nowrap select-none",
    "transition-[transform,box-shadow,background-color,border-color,color] duration-(--dur-1) ease-(--ease-out)",
    // Grounded: hover changes light, a press sinks in. Reduced motion keeps only the light.
    "motion-safe:active:not-aria-[haspopup]:scale-[0.97] motion-safe:active:duration-[60ms]",
    "aria-busy:cursor-progress",
    "disabled:pointer-events-none disabled:not-aria-busy:border-border disabled:not-aria-busy:bg-surface-2 disabled:not-aria-busy:bg-none disabled:not-aria-busy:text-text-3 disabled:not-aria-busy:shadow-none disabled:not-aria-busy:after:hidden",
    "data-[offline=blocked]:cursor-not-allowed data-[offline=blocked]:border-dashed data-[offline=blocked]:border-offline/60 data-[offline=blocked]:bg-surface-2 data-[offline=blocked]:bg-none data-[offline=blocked]:text-offline data-[offline=blocked]:shadow-none data-[offline=blocked]:after:hidden data-[offline=blocked]:active:scale-100",
    "aria-invalid:border-destructive",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    // A trailing arrow points where the key goes: it nudges on hover.
    "[&_[data-icon=inline-end]]:transition-transform [&_[data-icon=inline-end]]:duration-(--dur-1) motion-safe:hover:[&_[data-icon=inline-end]]:translate-x-0.5",
  ],
  {
    variants: {
      variant: {
        primary,
        default: primary,
        secondary,
        outline: secondary,
        ghost:
          "text-muted-foreground hover:bg-surface-2 hover:text-foreground aria-expanded:bg-surface-2 aria-expanded:text-foreground aria-[current=page]:bg-surface-2 aria-[current=page]:text-foreground",
        danger,
        destructive: danger,
        link: "h-auto! rounded-sm px-0! text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground",
      },
      size: {
        default: "h-control gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-control-xs gap-1 px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-control-sm gap-1 px-3 text-[0.8125rem] has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-control-lg gap-2 px-5 text-[0.9375rem] has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        icon: "size-control",
        "icon-xs": "size-control-xs [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-control-sm [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-control-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export type ButtonVariantProps = VariantProps<typeof buttonVariants>
