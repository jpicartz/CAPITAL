# CAPITAL

*Speak about what you sell. We help the world find it.*

The pitch demo for CAPITAL (AIS competition, UN SDG 8; earlier drafts called it TradeBridge). A small-business owner
photographs an item, describes it out loud, and gets a marketplace-ready listing,
then a step-by-step shipping guide when it sells.

**It is a demo, not a product.** Accounts (device-only), store connections, publishing,
the sale and shipping labels are simulated. The photo, the voice, the AI listing, the
read-back, the AI shipping guide and the "Help me" assistant are real.

For running it on stage, see **[DEMO.md](DEMO.md)**.

## Run it

```bash
npm install
echo 'ANTHROPIC_API_KEY=sk-ant-...' > .env.local   # this app's own key, not another app's
npm run dev
```

Without a key the app still works end to end: every AI call falls back to the saved
results in `src/lib/demo.ts`.

The default model is `claude-sonnet-5`, picked for on-stage speed (~9 s per listing
vs 11.6–15.4 s on Opus 5). `TRADEBRIDGE_MODEL=claude-opus-5` switches to Opus.

## How it fits together

| Piece | Where |
|---|---|
| Listening agent: photo + transcript → master listing (structured output) | `src/app/api/listing/route.ts` |
| Fulfillment guide: sale → 6 shipping steps, citing only known articles | `src/app/api/ship-guide/route.ts` |
| "Help me": short answers in the owner's language, aware of the current screen | `src/app/api/help/route.ts`, `src/components/HelpMe.tsx` |
| App frame: desktop sidebar, phone tabs, session guard | `src/components/AppShell.tsx`, `src/app/(app)/` |
| Simulated accounts (SHA-256 hashed password, device-only) | `src/lib/account.ts` |
| Knowledge pack: own-words summaries of official seller-help articles, with URLs | `src/lib/knowledge.ts` |
| Marketplace agent: one listing reshaped per store (deterministic) | `src/lib/platforms.ts` |
| Offline safety net: golden listing + guide, demo mode, backup | `src/lib/demo.ts`, `src/lib/ai.ts` |
| Voice in/out (browser speech recognition + speech synthesis) | `src/lib/speech.ts` |
| State (localStorage, no backend) | `src/lib/store.ts` |

The AI routes take data, never prompts, accept only same-origin browser requests, and
are rate limited per instance. Set a spend cap on the Anthropic key; that's the real
backstop.
