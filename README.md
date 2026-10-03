# TradeBridge

*Speak about what you sell. We help the world find it.*

The pitch demo for TradeBridge (AIS competition, UN SDG 8). A small-business owner
photographs an item, describes it out loud, and gets a marketplace-ready listing,
then a step-by-step shipping guide when it sells.

**It is a demo, not a product.** Login, store connections, publishing, the sale and
shipping labels are simulated. The photo, the voice, the AI listing, the read-back and
the AI shipping guide are real.

For running it on stage, see **[DEMO.md](DEMO.md)**.

## Run it

```bash
npm install
echo 'ANTHROPIC_API_KEY=sk-ant-...' > .env.local   # TradeBridge's own key, not another app's
npm run dev
```

Without a key the app still works end to end: every AI call falls back to the saved
results in `src/lib/demo.ts`.

Optional: `TRADEBRIDGE_MODEL=claude-sonnet-5` switches from the default `claude-opus-5`
if on-stage latency needs it.

## How it fits together

| Piece | Where |
|---|---|
| Listening agent: photo + transcript → master listing (structured output) | `src/app/api/listing/route.ts` |
| Fulfillment guide: sale → 6 shipping steps, citing only known articles | `src/app/api/ship-guide/route.ts` |
| Knowledge pack: own-words summaries of official seller-help articles, with URLs | `src/lib/knowledge.ts` |
| Marketplace agent: one listing reshaped per store (deterministic) | `src/lib/platforms.ts` |
| Offline safety net: golden listing + guide, demo mode, backup | `src/lib/demo.ts`, `src/lib/ai.ts` |
| Voice in/out (browser speech recognition + speech synthesis) | `src/lib/speech.ts` |
| State (localStorage, no backend) | `src/lib/store.ts` |

The AI routes take data, never prompts, accept only same-origin browser requests, and
are rate limited per instance. Set a spend cap on the Anthropic key; that's the real
backstop.
