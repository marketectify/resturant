# Master Foods & Pakwan Centre (MERN demo)

Online ordering demo for a Karachi restaurant: category menu, cart drawer, checkout (delivery or pickup, cash payment), table booking and an admin panel.

## Run it

1. Install MongoDB locally (or use Atlas). It is optional: without it the server runs on in-memory demo data that resets on restart.
2. Copy `server/.env.example` to `server/.env` and edit it.
3. `npm run install:all` then `npm run dev`
4. Site: http://localhost:5173 | Admin: http://localhost:5173/#/admin (password = `ADMIN_PASSWORD` in `.env`)

## Pages

| Route | What |
| --- | --- |
| `#/` | Menu with sticky category pills, search, cart drawer |
| `#/checkout` | Delivery / Pickup toggle, order form (mobile number format `03xx-xxxxxxx`), cash payment, "remember my details" (stored only in the customer's browser), order confirmation with item list, "Send order on WhatsApp" button |
| `#/track` | Order tracking: order number + the mobile number used for the order, shows a progress timeline |
| `#/book` | Table booking |
| `#/admin` | Orders (with status), bookings and menu management |

## Customise

- Business details (name, phone, hours, map, delivery areas): `client/src/config.js`
- Menu items and categories: `shared/menu.json` (used as the first-run seed and as the offline fallback), or add items from the admin panel. Item pictures: set an image URL in the admin form, otherwise an emoji tile is shown.
- Delivery fee: `DELIVERY_FEE` in `server/.env` (default 180). Prices and totals are always calculated on the server.
- Background: `client/public/bg.svg` (fixed behind the whole site). To use your own photo, copy it to `client/public/bg.jpg` and change `/bg.svg` to `/bg.jpg` in `client/src/style.css` (`body::before`).

## Offline / static demo mode

If the API cannot be reached (for example the client is hosted on a static host), the menu comes from `shared/menu.json` and placing an order shows a clearly marked demo confirmation instead of sending anything. If the API is hosted elsewhere, build the client with `VITE_API_URL=https://your-api.example.com`.

## Deploy as one app

```
npm run install:all
npm run build   # builds client/dist
npm start       # the Express server also serves client/dist
```

Set `ADMIN_PASSWORD` and `MONGO_URI` in the server environment. If your host sets `NODE_ENV=production` during install, make sure dev dependencies (Vite) are installed for the build step.

## Tests

`npm test` runs the order pricing, order type, order tracking lookup and validation tests.


## Food photos

Drop photos into `client/public/menu/` named after the item (`chicken-biryani.jpg`, `seekh-kabab.jpg`, ...; see `client/public/menu/README.txt`). They show up automatically, and items without a photo keep the emoji tile. An image URL on the item (menu.json / admin form) takes priority.

## Menu page

The home page lists every category in one scrolling page. Clicking a category tab scrolls to that section, and scrolling the page switches the active tab.

## Demo mode (no server)

When the built site is on plain static hosting there is no `/api`, so `client/src/demo.js` answers the calls inside the browser (data kept in that browser's localStorage). Ordering, tracking, booking and the admin panel all work; admin password in demo mode is `master123`. Orders are only visible in the browser that placed them. With the real Express server running, the real API is used instead.

## Real server + MongoDB (Hostinger Node.js app + MongoDB Atlas)

1. **Database**: create a free MongoDB Atlas cluster (M0). Database Access -> add a user (username + password). Network Access -> add `0.0.0.0/0` (Hostinger's IP is not fixed). Connect -> Drivers -> copy the connection string and put the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/masterfoods?retryWrites=true&w=majority`
2. **Hostinger**: Websites -> Add website -> Node.js Apps -> import the GitHub repo `marketectify/resturant`, branch `main`. Settings:
   - Build command: `npm run build` (installs everything and builds the client)
   - Start command: `npm start`, entry file `server/index.js`, Node 20 or newer
   - Environment variables: `MONGO_URI` (the string above), `ADMIN_PASSWORD` (your own), `DELIVERY_FEE` (optional, default 180)
3. Open `https://<your-domain>/api/health`. `{"ok":true,"db":"mongodb"}` means orders are stored in MongoDB; `"db":"memory"` means the connection failed (the Hostinger logs show why).

The Express server serves the built site and the API from the same address, so no extra setup is needed. The first start fills the menu from `shared/menu.json`.

## Admin login

Password is the `ADMIN_PASSWORD` environment variable (default `master123` when it is not set). Stray spaces or quotes around the value are ignored. After changing the variable in Hostinger, redeploy / restart the app. `/api/health` shows `"adminPassword":"custom"` or `"default"` so you can tell which one is active. Login tokens are signed, so a restart does not log you out.

## Adding menu items

New items added to `shared/menu.json` are inserted into MongoDB once on the next start (bump `SEED_VERSION` in `server/index.js`). Items deleted later in the admin panel stay deleted.

Run `node scripts/photos.mjs` to see which items still need a photo. Photos can be .jpg, .webp, .png or .jpeg.

## Photo credits
Menu photos without a local file are hot-linked from Unsplash (map by name/category in `client/src/photos.js`). Photographers: Nathan Dumlao, Mario Raj, Yubraj Timsina, Eugene Krasnaok, tommao wang, Z Grills Australia, Hamid Roshaan, Frank from 5 AM Ramen, joe boshra, Zayed Ahmed Zadu, Durenne Loris, You Le, nrd, ShengGeng Lin, Vicky Ng, Joshua Ryder. Real restaurant photos placed in `client/public/menu/<slug>.jpg` take priority.

## Link preview, favicon, admin
- Favicon and app icons: `client/public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-*.png`. WhatsApp/Facebook link preview image: `client/public/og-image.jpg` (1200x630); tags are in `client/index.html` and point to `https://masterfoods.marketectify.com` (change that domain there if the site moves). WhatsApp caches previews, so a new link or a re-share may be needed after changes.
- Admin panel: Menu tab is a table with an Action column (edit / delete icons); Categories tab creates, renames and deletes categories (a category can only be deleted when it has no items).

## Welcome screen (name + location)
On a customer's first visit a welcome card asks for a name and (optionally) their location (browser permission) and area. It is saved in the browser (`mf-profile`, also pre-fills checkout) and POSTed to `/api/visitors`; the admin sees it under **Customers** with a Google Maps link. Limited to 10 submissions per hour per IP.

## Per-dish photos
`client/src/photos.js` has a `NAMED` map: one different Unsplash photo for every dish (picked from Unsplash search results by their captions, so a few may not be a perfect match: just change that entry). A real photo placed in `client/public/menu/<slug>.jpg` always wins.

## Customer accounts

Customers can sign up / log in with a **mobile number or e-mail + password** (`#/account`). Orders and table bookings made while logged in are saved under the account, and favourites follow the customer across devices. Passwords are hashed with scrypt on the server; login tokens are signed (HMAC) and last 90 days. The admin panel has an **Accounts** tab. In demo mode (no server) accounts live in the browser only.

## New client? Change the name in 5 minutes (white-label)

Everything that carries the business name lives in **one file: `shared/brand.json`**.

1. Copy this repo for the client (GitHub: *Use this template* / fork).
2. Edit `shared/brand.json`:
   - `name`, `short`, `tag` - full name, short name (used in headings), tagline
   - `logoTop` / `logoBottom` / `logoSub` - the words inside the round logo (keep each under ~8 letters)
   - `phone`, `phoneTel`, `whatsapp` (country code, digits only), `address`, `hours`, `mapQuery`, `city`
   - `site` - the client's real address, e.g. `https://pizzahub.pk` (used for the WhatsApp / Google link preview)
   - `description`, `shareDescription` - search / link-preview text (`{name}` and `{city}` are filled in)
   - `areas` - delivery areas in the checkout list, `promoLine`, `footerLine`, `themeColor`
3. Replace the pictures in `client/public/`: `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` and `og-image.jpg` (1200x630, the picture WhatsApp shows).
4. Menu: log in at `#/admin` and edit items/categories there (or replace `shared/menu.json` and `client/public/menu/` photos).
5. Deploy on its own Node app with its own `ADMIN_PASSWORD` and `MONGO_URI` (use a different database name per client).

The page title, link-preview text, web-app manifest, header/footer/logo, admin title, checkout areas and the WhatsApp message all follow `brand.json`.

## Online payment

- **JazzCash gateway** (needs a JazzCash merchant account and the Node server, not static hosting): set `JAZZCASH_MERCHANT_ID`, `JAZZCASH_PASSWORD`, `JAZZCASH_SALT`, `PUBLIC_URL` (the site address) and, once approved, `JAZZCASH_LIVE=1`. Without them the option stays hidden.
- **Wallet transfer** (works anywhere): fill `payNumber` (and `payName`, `payApp`) in `shared/brand.json`. Customers send the total, enter the TID, and you tick "Paid" in Admin > Orders.
