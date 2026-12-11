<div align="center">
  <img src="./public/icon.svg" alt="Casamia icon" width="88" height="88" />
  <h1>Casamia</h1>
  <p>
    <strong>Private, offline-first shared household inventory &amp; smart shopping list PWA.</strong><br />
    <sub>Designed for one-handed mobile use · Italian UI</sub>
  </p>
  <p>
    <a href="https://aimnana.github.io/casamia-pwa/">
      <img src="https://img.shields.io/badge/Open_PWA-GitHub_Pages-8b5cf6?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Open PWA on GitHub Pages" />
    </a>
    <img src="https://img.shields.io/badge/Offline_First-IndexedDB-ec4899?style=for-the-badge" alt="Offline-First IndexedDB" />
    <img src="https://img.shields.io/badge/Sync-Cloud_Firestore-2563eb?style=for-the-badge&logo=firebase&logoColor=white" alt="Sync Cloud Firestore" />
    <img src="https://img.shields.io/badge/UI-Italiano-059669?style=for-the-badge" alt="UI in Italian" />
  </p>
  <p>
    <a href="https://github.com/aimNana/casamia-pwa/issues/new?title=Request%3A%20English%20UI%20translation&body=Hi!%20I%20would%20love%20to%20use%20Casamia%20with%20an%20English%20UI.">
      <img src="https://img.shields.io/badge/English_UI%3F-Request_Translation-f59e0b?style=flat-square&logo=github&logoColor=white" alt="Request English UI translation via GitHub Issue" />
    </a>
  </p>
</div>

---

## Overview

**Casamia** keeps track of what is already in your fridge, freezer, pantry, and cabinets across two phones in real time — without subscriptions or clunky flat spreadsheets.

When an item runs out, it automatically moves into a shared **Da riprendere** (*To Restock*) checklist remembering its exact shelf so it can be put right back in one tap after grocery shopping.

---

## Preview

<table align="center">
  <tr>
    <td align="center" width="25%">
      <img src="./.github/assets/home.png" alt="Home screen with illustrated locations and alerts" width="185" /><br />
      <sub><strong>Home &amp; Alerts</strong></sub>
    </td>
    <td align="center" width="25%">
      <img src="./.github/assets/fridge.png" alt="Interactive fridge shelves illustration" width="185" /><br />
      <sub><strong>Shelf Illustrations</strong></sub>
    </td>
    <td align="center" width="25%">
      <img src="./.github/assets/scanner.png" alt="Barcode scanner with Open Food Facts lookup" width="185" /><br />
      <sub><strong>Barcode &amp; Quick Add</strong></sub>
    </td>
    <td align="center" width="25%">
      <img src="./.github/assets/shopping.png" alt="Smart shopping checklist and cart" width="185" /><br />
      <sub><strong>Da riprendere (Cart)</strong></sub>
    </td>
  </tr>
</table>

---

## Key Features

| Area | What it does |
| :--- | :--- |
| **Illustrated Spaces** | 7 customizable furniture models (**Frigo**, **Freezer**, **Dispensa**, **Armadietto**, **Mobile bagno**, **Cassettiera**, **Scatola**) with pastel category styling, shelf/drawer counts visible upfront, and responsive multi-column layout on foldables and wide screens. |
| **One-Tap Stock &amp; Smart Move (`⇄`)** | `+` / `−` steppers with automatic `±0.5` steps for `g` and `kg`, direct delete with a 4.5s *Undo* toast, and quick **`⇄` Move** between shelves/locations that defaults to moving `1` unit when splitting stocks (e.g., moving one opened jar from Pantry to Fridge). |
| **Auto Shopping List** | Reaching `0` automatically sends items to **Da riprendere** keeping track of their origin shelf; includes live *In Cart* ticking, 1-tap *Restock* back to place, batch checkout, and WhatsApp-ready clipboard copy. |
| **Expiry &amp; Low-Stock Alerts** | Optional expiry badges (highlighted 4 days ahead) and optional per-item minimum stock thresholds (with a bulk manager in **Opzioni**) that surface in Home under **Scorte in esaurimento** with a manual `+ Spesa` button. |
| **Fast Onboarding &amp; Barcode Scan** | Camera barcode scanning (`@zxing/browser`) with continuous burst mode, parallel lookup across **Open Food / Beauty / Products / Pet Food Facts**, shared custom barcode memory in Firestore, multiline list parser, and 1-tap staple presets. |
| **Offline-First &amp; Sync** | Works offline via Firestore IndexedDB persistence and merges concurrent `+1` / `−1` edits safely with atomic `increment` deltas, plus cross-shelf duplicate detection. |
| **Backup, Guides &amp; Polish** | Complete `.json` backup export/import (`merge` or `replace`), `Auto / Light / Dark` theme slider, smart Android Back gesture handling, discreet browser install banner, 4-step **Guida rapida** tutorial, **What&apos;s New** release modal, and an offline-cached illustrated **Manuale PDF** directly inside **Opzioni → Guida e aiuto**. |

---

## Privacy, Security &amp; Multi-Household Isolation

- **Private Google Sign-In:** Access is restricted through Firebase Authentication and Firestore Security Rules allowlists — no public read/write access and no unrelated account data is read.
- **Isolated Households:** Separate household archives live under independent Firestore paths (`/households/<householdId>/...`), keeping distinct households strictly isolated from one another.
- **Client-Side Photos:** Optional product photos are resized and compressed locally on-device (`~15–25 KB` JPEG) and stored inside the item document and JSON backup without external storage buckets.
- **Local-Only Mode:** Can also be tried offline on a single device without signing in.

---

## Tech Stack &amp; Local Development

- **Stack:** React 19, TypeScript 5.8, Vite 6, `vite-plugin-pwa` (Workbox), Firebase v13 (Auth &amp; Cloud Firestore), `@zxing/browser` &amp; `@zxing/library`, `lucide-react`.

```bash
# Install dependencies
npm install

# Start the local development server
npm run dev

# Build the production PWA bundle (includes TypeScript check)
npm run build

# Preview the built app locally
npm run preview
```

GitHub Pages deployment runs automatically on every push to `main` via GitHub Actions ([`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)).

---

## Use Your Own Firebase Backend (Self-Hosting)

Anyone cloning or forking this repository can connect it to their own free Firebase project (Spark plan) without touching the source code:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/), enable **Authentication → Google Sign-In**, and create a **Cloud Firestore** database.
2. Add your hosting domain (e.g. `localhost` or `<username>.github.io`) under **Authentication → Settings → Authorized domains**.
3. Copy [`.env.example`](./.env.example) to `.env.local` (or set repository variables/secrets when deploying) with your Firebase Web App config and custom `VITE_HOUSEHOLD_ID` / `VITE_HOUSEHOLD_LABEL`.
4. Restrict Firestore access with Security Rules so only your household emails can read/write:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAllowedPartner() {
      return request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email in [
          "partner1@gmail.com",
          "partner2@gmail.com"
        ];
    }

    match /households/my-home/{document=**} {
      allow read, write: if isAllowedPartner();
    }
  }
}
```

> No Firebase setup is needed just to try the app locally: tap **Continua solo su questo dispositivo** on the welcome screen to run in offline Local-Only mode.

---

## Installing as a PWA

1. Open **[https://aimnana.github.io/casamia-pwa/](https://aimnana.github.io/casamia-pwa/)** on Android (Chrome) or iOS (Safari).
2. Tap **Installa** on the top banner (or use **Browser Menu → Add to Home Screen**).
3. Once cached, the app launches full-screen and works offline.
