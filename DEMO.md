# Running the demo

## The hidden panel

**Long-press the TradeBridge logo** (top left, any screen) to open the demo panel:

- **Simulate a sale**: the newest listed item sells (Shopify if it's listed there).
  The notification drops in with a chime.
- **Offline demo mode**: skip the internet entirely and use the saved results.
- **Save last result as backup**: makes the most recent real AI listing (and its
  shipping guide, if one was generated) the offline fallback.
- **Load demo profile**: Lúcia, Cuero Lúcia, Montevideo, Spanish.
- **Script**: what to say so the offline backup matches.
- **Reset everything**: wipes listings and profile; keeps the saved backup.

If the AI fails or the network drops, the app silently uses the backup. A tiny grey
dot on the shipping steps is the only sign; the audience won't notice it.

## Script (~2.5 min)

1. Home screen, profile already set up (or show 1–2 onboarding steps, then **Usar perfil de demo**).
2. Tap the **Shopify** tile → take a photo of the bag.
3. Tap the mic and say (no price, on purpose):
   > Es un bolso de cuero que hago yo a mano en mi taller de Montevideo. Es de cuero
   > vacuno con curtido vegetal, color coñac, con correa larga regulable y hebilla de
   > bronce. Mide más o menos treinta por veinticinco centímetros. Tengo tres disponibles.
4. **Crear mi anuncio**: the four agents narrate while it builds.
5. The listing appears, and **it asks for the price instead of inventing one**. Say
   "cuatro mil quinientos pesos" → **Guardar**.
6. **Escucharlo en voz alta**: the read-back in Spanish.
7. Flip **ES → EN** at the top so the judges can read it. Flip back.
8. **Está bien así** → tick **Facebook Marketplace** too → tap **Ver anuncio** on Etsy
   to show it's already in English for global buyers → **Publicar en 2 tiendas**.
9. Facebook has no listing API, so: **En este teléfono** → copy a field or two.
   (Optional: **En otro dispositivo** shows the QR handoff.) → **Ya lo publiqué**.
10. Long-press the logo → **Simular una venta**. Tap the notification.
    The shipping guide is written in the background as soon as the item is posted
    (about 25–35 s), so the time spent on the Facebook step covers it. Fire the
    sale sooner and the guide screen shows "Preparing…" until it lands.
11. Walk 2–3 shipping steps: point at the **Fuente** chips (grounded in official
    seller help) and the label options. Finish with **Marcar como enviado**.

## Timing (measured 2026-10-03, real AI)

| Call | Opus 5 (default) | Sonnet 5 |
|---|---|---|
| Build the listing | 11.6–15.4 s | ~9 s |
| Shipping guide (background) | 26–34 s | not measured |

The building screen narrates for ~5.5 s. To switch models, set
`TRADEBRIDGE_MODEL=claude-sonnet-5` in `.env.local` and in Vercel, then restart / redeploy.

## Before the pitch

- [ ] Deployed URL opens on the demo phone over HTTPS (camera and mic need it).
- [ ] Mic permission granted once in advance. iPhone: Settings → Siri & Dictation on.
- [ ] One full rehearsal with the **real bag** and real AI, then **Save last result as
      backup**, so the offline fallback matches the prop.
- [ ] Turn wifi off and run steps 2–5 once with **Offline demo mode** to prove the net.
- [ ] Phone mirroring tested on the venue screen (iPhone: QuickTime over USB, or
      AirPlay; Android: scrcpy).
- [ ] Volume up (read-back and the sale chime).
- [ ] **Reset everything**, then **Load demo profile**, right before going on.

## Say it accurately

- Publishing and the sale are **simulated** for the demo. Say so if asked.
- The shipping guide is **grounded in each platform's official seller help**; don't
  say it was "trained on" those articles.
- Facebook Marketplace shipping is US-only; for Lúcia in Uruguay it's local pickup.
  Shopify doesn't sell labels in Uruguay; the guide tells her to use a local carrier.
