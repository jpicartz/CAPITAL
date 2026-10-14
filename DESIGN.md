# Design

Recorded from the built app on 2026-10-14. The visual world is the team's pitch deck, carried into an operating app: structure in navy, one gold accent, white pages, serif headlines.

## Color (tokens in `src/app/globals.css`)

| Token | Value | Role |
|---|---|---|
| `deep` | #1e2b4f | Navy: sidebar, phone header, primary buttons, headlines, Home band |
| `deep-2` | #2c3e61 | Second navy for panels on navy |
| `accent` | #dab365 | Gold: the one accent. Main call to action, short rules under titles, active tab, photo bottom edges, step rail. Text on gold is navy. |
| `accent-ink` | #8a6420 | Gold dark enough for text on white (4.9:1) |
| `teal` | #2b5797 | Link and selection blue, chart line |
| `cream` | #f4f5f8 | Page background (cool, like the deck's white slides) |
| `card` | #ffffff | Surfaces |
| `ink` / `muted` | #1b2340 / #5a6378 | Text / secondary text |
| `line` / `sand` | #e1e5ed / #e5e8ef | Hairlines / neutral fills and disabled |
| `peach` | #f6efdf | Light gold tint for notes and the demo-data label |

Token names predate the palette and name roles, not colors.

## Type

- Headlines (h1, h2) and big numbers: Playfair Display 600/700, the deck's face.
- Body and controls: Figtree, for legibility in forms on a phone.
- Occasional voice lines (business and city, tips, captions): Lora italic.
- Small uppercase labels stay sans.

## Shape and composition

- Near-square corners (4-8px); circles only for avatars, the mic and the plus.
- The deck's short gold rule (40-48px, 2px) under page titles.
- Product photos sit on a 3-4px gold bottom edge, like the deck's photo cards.
- Navy bars: desktop sidebar, phone header and task headers; white bottom tabs with a gold plus.
- Home leads with a navy band: greeting, business and city in Lora italic, the week as one serif sentence, the gold "Publish" button, and (laptop) the newest product framed.
- Sell flow: a numbered 1-5 step rail (Foto, Describe, Preguntas, Tu anuncio, Publica), the deck's slide 10 made live.
- Laptops use the full width: sell flow, product page and shipping place the photo in its own sticky column beside the work; section pages run to 1320px.

## States

Gold focus ring; gold text selection; listening mic turns gold with a navy icon; demo-data and saved-example labels on every simulated figure.
