# CAPITAL

*Speak about what you sell. We help the world find it.*

**[Open the live demo](https://trade-bridge-virid.vercel.app)** and, on the sign-up or log-in screen, tap
*Use demo account* (*Usar cuenta de demo*). Every screen is in Spanish and English.

The pitch demo for CAPITAL (AIS Tech Challenge, UN SDG 8). A small-business owner
photographs an item and describes it out loud. The AI works out what kind of product
it is, asks the few questions a buyer of that product would ask, researches what
similar products are listed for, and writes a marketplace-ready listing. When it
sells, there is a step-by-step shipping guide, and a results screen for visits and sales.

**It is a demo, not a product.** Accounts (device-only), store connections, publishing,
the sale, shipping labels and the results figures are simulated. The photo, the voice,
the AI questions, the AI listing, the web price research, the read-back, the AI
shipping guide and the "Help me" assistant are real.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, zod and the Claude API.

More detail: [PRODUCT.md](PRODUCT.md) (who it's for and the principles behind it),
[DESIGN.md](DESIGN.md) (the design system) and [DEMO.md](DEMO.md) (running it on stage).

## Run it

```bash
npm install
cp .env.local.example .env.local   # then add your Anthropic API key
npm run dev
```

Without a key, each AI step says so and offers the saved example. To run end to end
with no key or no internet, turn on **Offline demo mode** in the demo panel: it replays
the saved results in `src/lib/demo.ts` (or the product you saved at rehearsal).

The writing model is `claude-sonnet-5-5`, picked for on-stage speed (8–10 s per
listing; Opus 5.5 takes about 11 s). `TRADEBRIDGE_MODEL=claude-opus-5-5` switches to
Opus. The quick first look and the results note run on `claude-haiku-5-5` (~3 s).
Timings are in [DEMO.md](DEMO.md). (`TRADEBRIDGE_` is the project's earlier name.)

## How it fits together

| Piece | Where |
|---|---|
| First look: photo + words → product type, what was said, what to ask | `src/app/api/understand/route.ts` |
| Product playbooks: what buyers need to know, by type (the AI can't skip a required fact) | `src/lib/productTypes.ts` |
| Listening agent: photo + transcript + answers → master listing (structured output) | `src/app/api/listing/route.ts` |
| Price research: web search for similar products; only links the search returned are kept | `src/app/api/price-research/route.ts`, `src/lib/pricing.ts` |
| Results: demo visits and sales from a seeded generator, plus real simulated sales | `src/lib/analytics.ts`, `src/app/(app)/analytics/` |
| Results note: one observation and one next step, from the numbers only | `src/app/api/insights/route.ts` |
| Fulfillment guide: sale → 6 shipping steps, citing only known articles | `src/app/api/ship-guide/route.ts` |
| "Help me": short answers in the owner's language, aware of the current screen | `src/app/api/help/route.ts`, `src/components/HelpMe.tsx` |
| App frame: desktop sidebar, phone tabs, session guard | `src/components/AppShell.tsx`, `src/app/(app)/` |
| Simulated accounts (SHA-256 hashed password, device-only) | `src/lib/account.ts` |
| Knowledge pack: own-words summaries of official seller-help articles, with URLs | `src/lib/knowledge.ts` |
| Marketplace agent: one listing reshaped per store (deterministic) | `src/lib/platforms.ts` |
| Offline safety net: saved questions, listing, prices and guide; demo mode; backup | `src/lib/demo.ts`, `src/lib/ai.ts` |
| The demo account's four sample products | `src/lib/demoCatalog.ts` |
| Voice in/out (browser speech recognition + speech synthesis) | `src/lib/speech.ts` |
| State (localStorage, no backend) | `src/lib/store.ts` |

The AI routes take data, never prompts, accept only same-origin browser requests, and
are rate limited per instance. Set a spend cap on the Anthropic key; that's the real
backstop.
