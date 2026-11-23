# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Small-business owners in Latin America who already make and sell things (a bladesmith in Montevideo, a leather worker, a dressmaker, a home baker) but have little or no online presence. Many are older, more comfortable in Spanish than English, and use a phone, often in daylight in their workshop. The pitch audience (AIS Tech Challenge judges, UN SDG 8) sees the app mirrored from a phone and on a laptop.

## Product Purpose

CAPITAL helps an owner enter the online economy without becoming a technology expert: one photo and their own words become an honest listing for nine stores, with the questions a buyer would ask, live price research, step-by-step shipping with real carrier prices, and a view of how the business is doing. Success is an owner posting a real product, pricing it with evidence, and shipping an order.

## Positioning

It works from the owner's own words and asks instead of guessing: product-type playbooks decide what must be asked, the AI never invents a fact or a price, every price comparable carries a link the search actually returned, and shipping prices come from the carriers' own published tariffs with their sources.

## Operating Context

Phone-first web app (Next.js on Vercel), mirrored on stage; also used on laptops. Spanish and English on every screen. Publishing, sales, labels, accounts and the results figures are simulated in this pitch demo; the photo, voice, AI questions, listing, price research, shipping guide and Help me are real.

## Capabilities and Constraints

- Sell flow: photo, describe (typed or dictated), AI first look and questions, AI listing, choose stores, guided or simulated posting.
- Price research (live web search), cost check, analytics (demo data), shipping origin and real published rates (Uruguay and US), Help me assistant.
- Offline demo mode replays one saved product end to end.
- Owners' data stays on the device (localStorage); there is no backend database.

## Brand Commitments

- Name: CAPITAL. Pitch: AIS Tech Challenge × UN SDG #8, "Making the Digital Economy Easier to Enter."
- The app matches the team's pitch deck (2026-10-14, user decision): deep navy #1e2b4f, gold #dab365, white, slate blues; short gold rules; photo-led navy slides. Type (2026-11-23, user decision): Inter everywhere, heavy tight headlines, gradient only on hero headlines.
- Demo persona follows the deck's opening story: a bladesmith in Uruguay. The name used in the app (Raúl, "Cuchillos Raúl") is a placeholder until the real maker agrees.
- Say "simulated" and "grounded in official seller help"; never "trained on".

## Evidence on Hand

- Pitch deck: `~/Downloads/ais capital tech comp (1).pdf` (12 slides).
- Carrier tariffs used for shipping prices: Correo Uruguayo (valid 2025-11-01), DAC published base, USPS Notice 123 (2026-10-04); links in `src/lib/shipping.ts`.
- No real customer data, testimonials or sales exist; the results screen is labeled demo data. Sample product pictures are drawings until the team supplies photos.

## Product Principles

1. Ask, never guess: a missing fact becomes a question, a missing price stays missing until the owner sets it.
2. Show the source: prices, shipping rates and shipping steps link to where they came from.
3. The owner's language first, with the other one a tap away.
4. Honest demo: anything simulated says so on screen.

## Accessibility & Inclusion

Large tap targets and plain words for older, first-time sellers; Spanish and English throughout; voice input and read-aloud; works on a phone in daylight.
