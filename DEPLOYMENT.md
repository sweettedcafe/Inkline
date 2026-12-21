# Inkline — Deployment & Compliance Guide

Inkline is a mobile-first, responsive Progressive Web App (PWA) built with React 19, TypeScript, Tailwind CSS v4, Firebase Auth & Firestore, and `pdfjs-dist` (local on-device PDF extraction).

## 1. Local Development

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

### Environment Variables
Copy `.env.example` to `.env` if configuring optional server features. Client Firebase configuration is stored in `firebase-applet-config.json`.

---

## 2. Production Web Build

```bash
npm run build
npm run lint
```

Static production assets (including the generated service worker `sw.js`, Web App Manifest `manifest.webmanifest`, and icons) are output to `dist/`.

You can deploy `dist/` to any HTTPS static host:
- **Vercel (Configured via `vercel.json`):**
  1. Push this repository to GitHub (keep `firebase-applet-config.json` and `vercel.json` committed).
  2. Import the repository in **Vercel** — framework preset auto-detects **Vite**, build command `npm run build`, output directory `dist`.
  3. After your first deploy, copy your Vercel domain (e.g., `your-app.vercel.app`) and add it under **Firebase Console → Authentication → Settings → Authorized domains** so Google sign-in works without errors.
  4. `vercel.json` automatically configures SPA rewrites, `Cross-Origin-Opener-Policy: same-origin-allow-popups` for Google login popups, `.mjs` MIME types for the PDF reader worker, and no-cache headers for `sw.js` and `manifest.webmanifest`.
- **Firebase Hosting**: `firebase init hosting` → set public directory to `dist` → `firebase deploy --only hosting`
- **Netlify**: Framework preset `Vite`, build command `npm run build`, output directory `dist`.

> **Important:** Service workers and `beforeinstallprompt` require HTTPS in production (localhost is exempt).

---

## 3. Mobile Deployment (PWA + Native App Stores)

### Option A: Installable Progressive Web App (Zero App Store Friction)
- **Android (Chrome / Edge):** Tap the in-app **Install App** button in Settings or the top bar, or choose *Add to Home Screen*.
- **iOS (Safari):** Tap **Share** → **Add to Home Screen**. `apple-touch-icon.png` (180×180) and `apple-mobile-web-app-capable` are preconfigured in `index.html`.
- Offline reading of preloaded books and cached assets is powered by Workbox via `vite-plugin-pwa`.

### Option B: Build a Real Installable Android APK (2 Ways)

1. **GitHub Actions (No Android Studio Required):**
   - Push this repository to GitHub (includes `capacitor.config.json` and `.github/workflows/build-android-apk.yml`).
   - Open the **Actions** tab → select **Build Inkline Android APK** → click **Run workflow**.
   - Download the generated `Inkline-Android-APK` (`app-debug.apk`) artifact.
2. **PWABuilder (From your live Vercel URL):**
   - Open [pwabuilder.com](https://www.pwabuilder.com/), enter your live Vercel URL, and package as an Android APK/AAB.
3. **Wire the One-Tap APK Download Button in the App:**
   - Upload your compiled `inkline.apk` to GitHub Releases or `public/downloads/inkline.apk`.
   - Set `VITE_ANDROID_APK_URL` in Vercel **Project Settings → Environment Variables** (e.g. `https://your-app.vercel.app/downloads/inkline.apk` or your GitHub Release link) and redeploy.

### Option C: Build Locally with Capacitor
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

---

## 4. Firebase Security & Rules Deployment

Deploy hardened Firestore security rules whenever `firestore.rules` changes:
```bash
firebase deploy --only firestore:rules
```
Enable **Google Sign-In** in Firebase Console → Authentication → Sign-in method, and add your production domain to **Authorized domains**.

---

## 5. Philippine Data Privacy Act (RA 10173) Summary

Inkline implements privacy-by-design aligned with **Republic Act No. 10173 (Data Privacy Act of 2012)** and **NPC Circulars**:

- **Transparency:** Clear in-app Privacy Notice detailing what data is collected (Google display name/email, book metadata, highlights, notes, bookmarks, collections, reading stats) and why.
- **Legitimate Purpose & Data Minimization:** Uploaded PDF files are parsed **entirely on-device in the browser** via `pdfjs-dist`. Full PDF contents stay locally in `IndexedDB` and are never uploaded to third-party servers.
- **Proportionality & Security:** Per-user Firestore subcollections enforce strict ownership isolation (`request.auth.uid == userId`), email verification gates, and schema validation.
- **Rights of Data Subjects:**
  - *Right to Access & Data Portability:* One-click JSON export in the Privacy Center.
  - *Right to Object / Withdraw Consent:* Toggle optional reading analytics consent anytime.
  - *Right to Erasure / Blocking:* One-click complete deletion of all local and cloud reading records.
  - *Right to Be Informed / Lodge a Complaint:* Contact details for the Data Protection Officer (DPO) and reference to the National Privacy Commission (NPC, privacy.gov.ph).

*Note: Before launching commercially in the Philippines, update the DPO contact email in `src/components/PrivacyView.tsx` and register with the National Privacy Commission if required under NPC registration thresholds.*
