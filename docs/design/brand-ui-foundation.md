# Brand and UI foundation — v1 draft

**State:** first implementation slice for review. The product name remains **Event Registration**; no new product name or full identity system is being claimed.

## Direction

A calm, modern campus-events interface: keep the familiar deep-green identity and warm neutral canvas. The current UI is primarily English, with selected Thai navigation labels; keep the document language accurate until full UI localization is planned. The initial mark is a small “people connected around an event” symbol, intended to suggest participation rather than a specific event type. It is a candidate direction, not a final trademark/logo approval.

## UI tokens

| Token | Value | Use |
|---|---|---|
| Brand 950 | `#103b30` | Main text / strongest green |
| Brand 800 | `#0d5f47` | Existing brand anchor |
| Brand 700 | `#0d704d` | Primary actions |
| Brand 100 | `#e8f2ec` | Selected navigation / subtle emphasis |
| Canvas | `#f4f7f5` | Page background |
| Surface | `#ffffff` | Cards and header |
| Focus ring | `#9a5b00` | Visible keyboard focus |

Fonts remain system/Inter fallback; this slice adds no network font or dependency. Components keep current route labels and server-driven state.

## Included in this slice

- Replace the placeholder “ER” square with an SVG community/event mark; use the same asset as the favicon.
- Refine the shared header and navigation for desktop and narrow screens.
- Use a responsive grid for event cards and consistent focus/touch affordances.
- Respect reduced-motion preferences and retain the existing product name.

## Guardrails and next review

- This is only the visual foundation. It does not change authentication, authorization, event creation, registration, capacity, cutoff, or persistence behavior.
- The 44px control height is a product design target, not a claim of WCAG conformance. Keyboard focus and responsive layout still need visual/manual QA at 320px, 375px, 390px, and desktop widths.
- Review the icon at favicon scale and choose whether to keep/refine it before treating it as final brand art.
- Next slice should audit participant and organizer loading/empty/error/full/closed states and coordinate any overlapping CSS ownership with F-06 before touching those flows.
