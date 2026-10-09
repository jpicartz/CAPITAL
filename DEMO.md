# Running the demo

## The hidden panel

**Long-press the CAPITAL logo** (top left / sidebar, any screen) to open the demo panel.
It's also in **Settings → Demo tools**.

- **Simulate a sale**: the newest listed item sells (Shopify if it's listed there).
  The notification drops in with a chime.
- **Offline demo mode**: skip the internet entirely and use the saved results.
- **Save last result as backup**: makes the most recent real AI listing (and its
  shipping guide, if one was generated) the offline fallback.
- **Load demo profile**: signs in as Lúcia (Cuero Lúcia, Montevideo, Spanish), with
  Shopify + Etsy connected and Facebook guided. Also on the sign-up / log-in screens as
  **Usar cuenta de demo**. Demo password: `demo1234`.
- **Script**: what to say so the offline backup matches.
- **Reset everything**: wipes listings and profile; keeps the saved backup.

If the AI fails or the network drops, the app retries once, then says so and offers
**Try again** or **Use the demo example**. It never silently swaps in the example,
because the example is one specific leather bag. For a pitch with shaky wifi, turn on
**Offline demo mode** beforehand and stick to the bag script.

## Script (~2.5 min)

1. Optional: show **Crear cuenta** for a few seconds (the account step), then use
   **Usar cuenta de demo** to land on Home as Lúcia.
2. Tap the **Shopify** card under "Tus canales de venta" → take a photo of the bag.
3. Tap **Dictar** in the description box and say (no price, on purpose), or type it:
   > Es un bolso de cuero que hago yo a mano en mi taller de Montevideo. Es de cuero
   > vacuno con curtido vegetal, color coñac, con correa larga regulable y hebilla de
   > bronce. Mide más o menos treinta por veinticinco centímetros. Tengo tres disponibles.
4. **Escribir mi anuncio**: the four agents narrate while it builds.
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
    (about 20 s), so the time spent on the Facebook step covers it. Fire the
    sale sooner and the guide screen shows "Preparing…" until it lands.
11. Walk 2–3 shipping steps: point at the **Fuente** chips (grounded in official
    seller help) and the label options. Tap **¿No lo entiendes? Pregunta** on a step to
    show **Ayúdame** answering about that exact step. Finish with **Marcar como enviado**.

**Help me (Ayúdame)** works on every screen: the floating button on phones, **Pedir
ayuda** in the desktop sidebar, **Preguntar a CAPITAL** on each store in Ayuda por
tienda. It answers in the owner's language, knows the current screen, and cites the
official article. If the AI is unreachable it says so and links the official help center.

## Timing (measured 2026-10-03, real AI)

| Call | Sonnet 5 (default) | Opus 5 |
|---|---|---|
| Build the listing | 9.0–9.5 s | 11.6–15.4 s |
| Shipping guide (background) | ~19 s | 26–34 s |

The building screen narrates for ~5.5 s. To use Opus instead, set
`TRADEBRIDGE_MODEL=claude-opus-5` in `.env.local` and in Vercel, then restart / redeploy.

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

## Editing, deleting, food delivery

- **Edit**: open a product → **Editar**. Change the text in your language; CAPITAL
  rewrites the other language with AI (~5 s). Photo, price, currency and details too.
  If the translation fails, it saves your language and says the other wasn't updated.
- **Delete**: **Eliminar** on the product, always confirmed. The **×** on a store row
  takes it off just that store. Stores with an order on them can't be removed.
- **Uber Eats / DoorDash** (guided): the listing becomes a menu item (name,
  description, price, menu section, ingredients and allergens). The AI asks for
  allergens instead of guessing. A delivery sale has a local customer and a
  "Prepara tu pedido" guide: prepare, check, tap Ready for pickup, hand to the
  courier — grounded in Uber Eats / DoorDash merchant help pages (verified 2026-10-05).

## Selling copy and currency

- The AI's description is selling copy: a hook, what it's like to own, a "•" spec
  list, and a closing line. It still never invents facts (materials, sizes, how it
  ages, durability, uses, gifts). Tested on the bag script: digits for sizes, "tú".
- **Mejorar con IA** (in Editar / Editar detalles) rewrites the current description
  into selling copy in both languages (~2 s), with **Deshacer** to undo.
- **Currency**: the price question has **Dólares (USD)** next to the local currency
  (and "Otra moneda"). Saying "dólares" picks USD automatically. **Ajustes → Moneda de
  tus precios** sets dollars as the default for every new price.
