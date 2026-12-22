# Running the demo

## The hidden panel

**Long-press the CAPITAL logo** (top left / sidebar, any screen) to open the demo panel.
It's also in **Settings → Demo tools**.

- **Simulate a sale**: the newest listed item sells (Shopify if it's listed there).
  The notification drops in with a chime.
- **Offline demo mode**: skip the internet entirely and use the saved results.
- **Save last result as backup**: makes the most recent real AI result the offline
  fallback: the questions, the listing, the price research and the shipping guide
  (if one was generated), so offline mode replays that exact product.
- **Load demo profile**: signs in as Raúl (Cuchillos Raúl, Montevideo, Spanish), the
  bladesmith from the deck's opening slide, with Shopify + Etsy connected, Facebook
  guided, and **four sample products already posted** (a chef's knife, a leather
  sheath, a verijero, a hatchet) so Products and Resultados have a history. Also on
  the sign-up / log-in screens as **Usar cuenta de demo**. Demo password: `demo1234`.
  Raúl and the shop name are placeholders, and the product pictures are drawings:
  swap in the real maker's name and photos if they agree to be in the demo.
- **Script**: what to say so the offline backup matches.
- **Reset everything**: wipes listings and profile; keeps the saved backup.

If the AI fails or the network drops, the app retries once, then says so and offers
**Try again** or **Use the demo example**. It never silently swaps in the example,
because the example is one specific knife. For a pitch with shaky wifi, turn on
**Offline demo mode** beforehand and stick to the knife script (or to the product you
rehearsed and saved). Offline mode replays one product from start to finish; it
cannot understand a different one.

## Script (~3.5 min)

1. Optional: show **Crear cuenta** for a few seconds (the account step), then use
   **Usar cuenta de demo** to land on Home as Raúl. The navy header tells the week in
   one line (visits, sales, money in): the app already tracks how the business is doing.
2. Tap the gold **Publicar un producto** → take a photo of the knife.
3. Tap **Dictar** in the description box and say (no steel, no length, no price, on
   purpose), or type it:
   > Es un cuchillo criollo que forjo yo a mano en mi taller de Montevideo. El mango
   > es de madera de guayubira con remaches de bronce y viene con funda de cuero.
   > Tengo dos disponibles.
4. **Continuar**: about 3 seconds while the AI takes a first look. The numbered steps
   across the top (1 Foto … 5 Publica) are the deck's slide 10, live.
5. **Unas preguntas rápidas**. This is the judges' "smarter AI" point, so slow down:
   - **Tipo de producto: Cuchillos y herramientas**: it recognized what this is.
   - **Lo que ya me dijiste**: forged by hand, guayubira handle, leather sheath, two
     available. It does not ask again about anything already said.
   - It asks exactly what a knife buyer needs and hasn't been told: **the steel** (tap
     *Acero al carbono*) and **the blade length** (type 14, cm).
   - To show the range, say what a different product gets: a dress is asked size and
     fabric, earrings the metal and the length, food the ingredients and allergens.
6. **Precio** → tap **Investigar precios**. The search started when this screen
   opened, so it usually lands within a few seconds (a cold search takes 10–20 s).
   Show the suggested price, the dots (each one is a real listing), **Ver los N
   productos** (tap one: it opens the real page), and **¿Cubre tus costos?** with
   materials, hours and the store fee. Say: *these are prices listed today, not
   sales, and the owner decides.* Tap **Usar** or type your own.
7. **Escribir mi anuncio** (~9 s). The listing uses the owner's answers; **Datos clave** shows
   it has what buyers of this kind of product look for.
8. **Escucharlo en voz alta**: the read-back in Spanish. Flip **ES → EN** at the top
   so the judges can read it. Flip back.
9. **Está bien así** → tick **Facebook Marketplace** too → tap **Ver anuncio** on Etsy
   to show it's already in English for global buyers → **Publicar en 2 tiendas**.
10. Facebook has no listing API, so: **En este teléfono** → copy a field or two.
    (Optional: **En otro dispositivo** shows the QR handoff.) → **Ya lo publiqué**.
11. Long-press the logo → **Simular una venta**. Tap the notification.
    The shipping guide is written in the background as soon as the item is posted
    (about 15 s), so the time spent on the Facebook step covers it. Fire the
    sale sooner and the guide screen shows "Preparing…" until it lands.
12. First it asks **¿Desde dónde lo envías?** (prefilled with Montevideo) and the boxed
    weight (a knife starts at 1 kg), and shows the cheapest real option right away (Correo Uruguayo, $U 195 to
    Punta del Este). Tap **Ver los pasos**. On the label step, show the three carriers
    with their published prices and sources. An Etsy or eBay sale goes to a buyer in
    the US, which shows Correo Uruguayo's international prices instead.
    Walk 2–3 shipping steps: point at the **Fuente** chips (grounded in official
    seller help) and the label options. Tap **¿No lo entiendes? Pregunta** on a step to
    show **Ayúdame** answering about that exact step. Finish with **Marcar como enviado**.
13. Tap **Resultados** (bottom right). The sale you just simulated is in the numbers.
    Show visits per day (slide a finger along the line), **Por tienda**, **Por
    producto**, and the AI's note. Say it plainly: *the figures are demo data; the
    sale we just made is real app state.*

If time is short, cut steps 8 and 10, or stop after step 9 and jump to Resultados.

**Help me (Ayúdame)** works on every screen: the floating button on phones, **Pedir
ayuda** in the desktop sidebar, **Preguntar a CAPITAL** on each store in Ayuda por
tienda. It answers in the owner's language, knows the current screen, and cites the
official article. If the AI is unreachable it says so and links the official help center.

## Timing (measured 2026-10-11, real AI)

| Call | Model | Time |
|---|---|---|
| First look: type + questions | Haiku 5.5 | 2.8–4.2 s |
| Write the listing | Sonnet 5.5 (default) | 7.9–10.3 s |
| Write the listing | Opus 5.5 | 10.8–10.9 s |
| Write the listing | Sonnet 5 (the old default) | 10.1–14.3 s |
| Price research (web search) | Sonnet 5.5 | 8–23 s, usually 11–16 |
| Shipping guide (background) | Sonnet 5.5 | ~15 s |
| Results note | Haiku 5.5 | 2–3 s |

Opus 5.5 writes slightly nicer copy for about one more second. To use it, set
`TRADEBRIDGE_MODEL=claude-opus-5-5` in `.env.local` and in Vercel, then restart /
redeploy. Price research and the shipping guide follow the same setting.

## Before the pitch

- [ ] Deployed URL opens on the demo phone over HTTPS (camera and mic need it).
- [ ] Mic permission granted once in advance. iPhone: Settings → Siri & Dictation on.
- [ ] One full rehearsal with the **real product** and real AI, **including
      Investigar precios**, then **Save last result as backup**, so the offline
      fallback matches the prop (questions, listing, prices and guide).
- [ ] Turn wifi off and run steps 2–7 once with **Offline demo mode** to prove the net.
- [ ] Price research is a live web search: results change between runs. Look at
      what it found in rehearsal so nothing on stage surprises you.
- [ ] Phone mirroring tested on the venue screen (iPhone: QuickTime over USB, or
      AirPlay; Android: scrcpy).
- [ ] Volume up (read-back and the sale chime).
- [ ] **Reset everything**, then **Load demo profile**, right before going on.

## Say it accurately

- Publishing and the sale are **simulated** for the demo. Say so if asked.
- **Resultados is demo data.** The visits and most of the sales are generated (the
  same numbers every time, not random); only a sale you simulate is real app state.
  Reading real store analytics needs each store's API, which is on the roadmap.
- **Price research shows asking prices from live listings**, found by a web search,
  not what things sold for. Every listing shown has a link you can open; a price
  the AI can't point to a search result for is dropped by the server.
- The product types and what each one must be asked are written down in the app
  (`src/lib/productTypes.ts`); the AI picks the type and words the questions.
- The sample products in the demo account have drawings, not photos.
- The shipping guide is **grounded in each platform's official seller help**; don't
  say it was "trained on" those articles.
- **Shipping prices are the carriers' own published prices**, not live quotes:
  Correo Uruguayo's tariff (valid from Nov 1, 2025: a parcel inside Uruguay up to
  2 kg is $U 195), DAC's published base ($U 229 + 10% postal tax, +$U 50 to the
  door) and USPS retail (Oct 4, 2026). Each option links its source. The final
  price is whatever the carrier charges at the counter. Pesos show as **$U** so
  nobody reads them as dollars.
- Facebook Marketplace shipping is US-only; for a seller in Uruguay it's local pickup.
  Shopify doesn't sell labels in Uruguay; the guide says to use a local carrier.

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
  ages, durability, uses, gifts). Tested on bag, dress, earrings and knife scripts: digits for sizes, "tú".
- **Mejorar con IA** (in Editar / Editar detalles) rewrites the current description
  into selling copy in both languages (~2 s), with **Deshacer** to undo.
- **Currency**: the price question has **Dólares (USD)** next to the local currency
  (and "Otra moneda"). Saying "dólares" picks USD automatically. **Ajustes → Moneda de
  tus precios** sets dollars as the default for every new price.
- **Changing an existing price's currency converts it** at today's exchange rate
  (ExchangeRate-API's daily rate, shown with its date): in **Editar**, $U 7.900
  becomes US$ 196, with **Deshacer**. A suggested price from price research converts
  the same way. A number the owner just typed doesn't: picking its currency says what
  the number means. Changing **Moneda de tus precios** in Ajustes offers to convert
  the products already priced in another currency, also with undo.

## Smart questions, price research, results

- **Questions before writing**: after the description, the AI names the product
  type (ten types, from bags to food to vintage), lists what it already understood,
  and asks up to four things a buyer of that type needs, with answers to tap, then
  the price. **Cambiar** switches the type and its questions. Everything can be
  skipped; a skipped fact is left out, never guessed.
- **Investigar precios**: on the price question, in **Editar**, and on the product
  page. Pricing in pesos searches local marketplaces; pricing in dollars searches
  international ones (Etsy, eBay). With fewer than three comparables it shows what
  it found and suggests nothing.
- **Resultados**: 7 or 30 days. The % under Visitas and Ventas compares with the
  days before, and only shows when a product was up for that whole earlier period.
- On phones **Mi negocio** moved into **Ajustes** to make room for the Resultados tab.

## The look

The app uses the pitch deck's world: navy (#1e2b4f) for structure, gold (#dab365) as
the one accent, white pages like the deck's content slides, and photos framed with a
gold bottom edge like slide 2. Type is one font, Inter, with heavy tightly set
headlines; the Home greeting and the sign-in tagline carry a white-to-gold gradient. On a laptop every screen uses the full
width: the sell flow, product page and shipping keep the photo in its own column
beside the work. Pesos print as **$U**.
