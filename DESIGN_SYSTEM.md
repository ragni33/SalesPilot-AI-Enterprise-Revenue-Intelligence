# Design system

## Mark

A flight path leaving the horizon. Solid silver is ground covered, blue is the calculated climb, and the violet waypoint is a suggestion that a person still has to accept. Source: `Mark` in `src/components/ui.tsx`.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--bg`, `--pane`, `--raise` | `#08090C` `#0F1116` `#151820` | Obsidian ground, graphite panes, raised layers |
| `--silver` | `#C9D0DC` | Booked revenue, selected controls |
| `--blue` | `#2F6BFF` | Calculated values, primary action |
| `--violet` | `#A27BFF` | Simulated AI, always hatched or dashed |
| `--clear`, `--watch`, `--exposed` | `#5CC9A0` `#F2B04A` `#FF7A7F` | Risk, always with a shape and a label |

Blue and violet sit close together for some colour-blind readers. The hatching and the label carry the difference.

## Type

Archivo, variable in width and weight. Tabular numerals everywhere. Nothing smaller than 11 px.

## Layout

- Panes share hairlines and fill the width. There are no floating cards.
- The **horizon** under the navigation shows closed, weighted and missing revenue in every module.
- Headings state the finding, for example "Q4 2026 is on course to finish €1.08M below target".
- Layout reacts to the width of its container (container queries), so the app also works inside another page.

## Accessibility

Keyboard access to every control, including map nodes. Each chart has a table view. Dialogs hold focus and return it. Movement stops when the system asks for reduced motion.
