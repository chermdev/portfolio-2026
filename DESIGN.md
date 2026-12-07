# chermdev design system

This is Charlie’s (chermdev) personal site: who he is, what he builds, and free tools that run in the browser. It should read like a developer’s workbench: precise, calm, and specific. Every page should make clear in seconds who made it and what is here. Prefer concrete statements (a role, a stack, a real repo) over slogans.

## Source of truth

- `packages/ui/src/styles.css` owns all visual tokens and shared compositions.
- `packages/ui/src/components/` owns the installed shadcn primitives. Import through `@portfolio/ui/components/*`.
- `/system-design` is the live component reference. Add or update its examples whenever a reusable visual pattern changes.
- Application pages compose these foundations using Tailwind. Do not add local color literals, arbitrary spacing, page-level style blocks, or duplicated CSS. If a value is missing, add a named token or a shared variant first.
- Dynamic data visualization geometry, animation transforms, and shadcn positioning variables are the exceptions: those values describe runtime geometry, not page styling.

## Art direction

Palette: white `#ffffff`, ink `#171717`, neutral surfaces `#f5f5f5`, lilac `#e9e5f1`. Dark backgrounds use near-black `#090909` with neutral charcoal surfaces. Dark mode remaps semantic roles in the same token file. Never use separate page-specific dark palettes.

Manrope is the self-hosted variable typeface. Display text uses the shared fluid scale, medium weight, and deliberate line breaks. Body text has comfortable leading and stays under 68 characters where practical. Metadata (paths, stacks, categories, status, section labels) uses `.meta`: the system monospace stack, small and muted. It is the workbench accent; do not use it for body copy. Labels use sentence case; no decorative numbering or repeated uppercase eyebrows.

Layout concept:

```text
desktop: [ identity     navigation     theme / contact ]
         [ who I am / actions      on-this-site index  ]
         [ about: heading + focus areas   story        ]
         [ selected projects (screenshot cards)        ]
         [ tools intro       tool widgets by category  ]
         [ contact                                     ]
mobile:  [ identity                         menu/theme ]
         [ who I am / actions                         ]
         [ on-this-site index                         ]
         [ about / projects / tools / contact, stacked ]
```

All content aligns to `.page-shell`. Section spacing uses `.section`, `py-section`, or `pt-section`. The global max width, gutters, text scales, and radius are CSS variables exposed through Tailwind. Tailwind's shared spacing scale handles gaps, padding, and margins; do not invent per-page pixel values. Inner page headers (`/tools`, `/projects`, tool pages) start with `pt-12 pb-section`; `.section` spacing is for the sections below them. The home hero uses `.hero-gradient`, a static violet, blue, and teal light from the `--glow-*` tokens; the home pulls it up under the header so the navbar shares it. Keep it soft enough that text never needs a backdrop. The chrome torus knot still (`/sculpture.png`) is only the OG image mark. Avoid other decorative gradients and motion.

## Components

- Compose shadcn components before building a new control. Prefer variants over class overrides; `className` should mainly place a component in the layout.
- Number inputs use `NumberInput` (or `useNumberInput` for a custom-styled `<input>`) from `@portfolio/ui/components/number-input`: it shows thousands separators while the stored value stays a plain numeric string. Do not use `type="number"`.
- Forms use FieldGroup, Field, FieldLabel, FieldDescription, and FieldError. Labels must be associated with their controls. Show invalid input beside the field and suppress invalid results.
- Small option sets use ToggleGroup. Select items belong inside SelectGroup. Dialog, Sheet, and Drawer require an accessible title.
- Use semantic tokens such as `bg-background`, `text-muted-foreground`, and `border-input`. Colors come from tokens, including errors, charts, and focus.
- Keep the outer radius equal to inner radius plus padding for nested surfaces. Use borders for structure and restrained shadows for elevation.
- Use Lucide consistently, with a 1.5 stroke beside regular text and 2 beside semibold text. Interactive icon controls require labels. Use Lucide components for all interface icons, including link arrows and playback controls; do not substitute Unicode glyphs or hand-drawn SVGs. Keyboard key labels and the brand mark are not interface icons.
- Astro pages must render anchors with `buttonVariants()`; React `asChild` does not forward props through Astro's static slot wrappers. React islands can use Button with `asChild` normally.
- The full available official shadcn catalog is installed. The upstream `questionnaire` item was missing from `new-york-v4` at setup; record its state in the gallery rather than impersonating an upstream component.

## Motion and accessibility

- Page content renders without entrance animation. Keep ordinary controls instant or within 150ms.
- CSS transitions name exact properties. Never use `transition-all`.
- Press feedback is `scale(0.96)` with a 150ms ease-out transition. Use Button's `static` prop where movement distracts.
- Theme icons crossfade between opacity 0/1, scale 0.25/1, and blur 4px/0 using `cubic-bezier(0.2, 0, 0, 1)`. Suppress page transitions during the theme swap.
- Respect reduced motion; stop any motion if the preference changes.
- Preserve visible focus, keyboard operation, logical heading order, and 44px primary touch targets. Do not animate keyboard-initiated feedback.
- Test desktop and narrow mobile in both themes. No horizontal page overflow; scrollable data tables are allowed.

## Content and sharing

Keep interface copy direct and specific. Do not invent client projects, testimonials, performance metrics, biography, or contact details. Public identity is “Charlie” / chermdev; do not publish his full name, employer, or city. GitHub and LinkedIn are the confirmed public contacts. Projects are the ones he lists, including client websites he chose to show; describe what each site does, not the client’s location. Websites and apps get a desktop screenshot in `apps/web/src/assets/projects` (1440×900, captured after load animations finish); repositories without an interface stay as rows. Planned tools may be listed as “Coming soon” and must move to the real tool list when they ship. Tools render as app widgets (`.tool-widget`, `.app-icon`): a solid icon tinted by `--glow-*` (Stripe uses its own logo and #635BFF), the name, and a value-free illustration of what the tool works out. Money tools never print an amount on the widget, because a lone figure on a card reads as the tool’s price: each shows a picture of what the tool works out, from `@portfolio/ui/components/share-chart`, with a legend that names each part and reads top-down like the graphic: `CashRegister` (a sale: bills you receive and coins for the Stripe fee), `TornPaper` (an object with its cut torn off: a banknote losing salary ISR, an invoice losing RESICO tax), `BlockShape` (a car or house built from cells of principal and interest) and `ShareBars` (growth over time). Pick a form that says what the tool does, not another generic pie. Proportions are computed at build time from the tool’s own defaults with `@portfolio/calculators`, never hand-drawn; thin parts stay visible (at least one cell or coin, or 8% of the object). Media tools have no default result, so their widgets list the formats they write instead. Media tools (`apps/web/src/components/media`) use `.dropzone` for files (with nothing loaded, the result pane is the drop target on desktop and the inputs-pane dropzone hides; on small screens the empty result pane hides) and `.crop-stage` with `.crop-box` for rotate and crop previews; edits apply in the order rotate → crop → resize → encode. Tool pages open as an app workspace (`ToolLayout` with `app`): a toolbar with the icon, title, breadcrumb, source date, and a “How it works” button that opens the guide in a side `<dialog>` (the guide stays in the HTML). The workspace sits in the page column (aligned with the header and logo) as a framed window: on desktop it is at least as tall as the screen under the header, with an inputs pane on the left and the result area on the right; the inputs pane sticks while the result scrolls (a pane taller than the screen scrolls to its end first). On small screens they stack. Only the page scrolls; panes never get their own scroll bars. The toolbar includes a tool switcher: every tool’s app icon, linked, with the current one marked (`aria-current`), so people can jump between tools. On small screens the title comes first and the switcher moves below the workspace as “More tools”, so the first screen is the tool. Result layouts respond to the result pane’s width with container queries (`@3xl:`, `@xl:`), not the viewport. Inputs are not in a card: one large primary amount (`AmountField`) with quick amounts, common switches, and secondary rates folded into `Settings` with a summary of current values. Field hints are one short line; the full explanation lives in the guide. Fields that apply to few people open behind a switch (RESICO's company withholding), presets are chips instead of a select plus an input (loan terms in years, with “Other” for exact months), and a unit picker sits beside its input (`NumberField` `addon`). The result is a `Receipt`: a stacked bar of where the money goes, itemized rows with − and =, and the formula with the user’s numbers folded under a “Formula” line (`Fold`, `.receipt-fold`). The headline amount is `Headline`, with cents stepped back (`.result-cents`). What an estimate leaves out folds under the bar as `Assumptions`, never as a paragraph between the answer and the receipt; conditional warnings that change the result stay visible. Each number appears once: the headline is the answer, the bar shows proportions, the receipt shows the math. Calculators lead with what the person keeps (take-home pay, what is left after tax); what is charged and how it was worked out come after it in the receipt. The ISR calculator adds an `Iceberg` (`@portfolio/ui/components/iceberg`): take-home pay is the tip above the water and the taxes and employer contributions sink below it. Every layer is to scale, so the waterline shows the real split, and the legend beside it gives every amount. Below the result, `Insights` adds answers derived from the same inputs as compact rows (`.insights`), and only numbers the receipt doesn’t already show (for Stripe: effective fee, the opposite direction for this amount, the other card type). On small screens `MobileResult` keeps the answer visible while the inputs are on screen. Guides use an intro plus native `<details>` questions (`.faq`).

Calculators must show editable assumptions, source dates, formula explanations, and limitations. Money uses tabular figures. Loan totals agree with the downloadable schedule. Never animate calculated numbers.

Open Graph source lives in `apps/web/scripts/generate-og.mjs`, with outputs in `apps/web/public/og`. Run `pnpm og` to regenerate. Use the same Manrope font, palette, and actual sculpture still; inspect both 1200×630 and 400×210. Secret Santa's shared links have their own pages and cards, drawn by `apps/web/src/lib/santa-og.ts` with the same canvas, font and palette plus the tool's gift art: the invite (`/tools/secret-santa/invite/<group>`) is drawn per request with the event name, date, budget and group size, never participant names; the organizer link (`/tools/secret-santa/organize#a=<token>`) has one card for every group, built at build time and marked with the organizer's crown, since its token stays after the `#`. Every indexable page gets canonical, description, large Twitter card, and an absolute OG image URL.

## Change verification

Run `pnpm check`, `pnpm test`, and `pnpm build`. For UI changes, inspect the relevant `/system-design` states and changed page at mobile/desktop sizes, light/dark, and reduced motion. Financial formula changes need independent domain review. Record meaningful limitations; do not claim visual coverage based only on a build.

## Languages and saved inputs

English lives at the root routes; Spanish uses `/es`. Use `@portfolio/i18n` translations for public copy, including labels, validation, metadata and downloads. Static Astro HTML is translated at render time by the shared middleware; React islands receive the locale explicitly and use the same catalog. Never translate React DOM nodes after hydration. Preserve the locale on internal links. Component API names stay in their original form.

Calculator drafts use independent versioned Zustand persist stores. Persist only inputs and view preferences, not computed results. Hydrate after the first client render to match server markup. Reset only the active calculator; keep language and theme unchanged.
