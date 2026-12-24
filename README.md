# Ganesh Kirana — Quick-Commerce Web App

A mobile-first Quick-Commerce storefront and owner admin dashboard for **Ganesh Kirana** (10–15 min doorstep delivery, Cash on Delivery), built with **Next.js App Router, Tailwind CSS, Lucide React, Firebase Firestore/Auth, and SheetJS (`xlsx`)**.

---

## Features

- **Customer Storefront (`/`)**: Live search, category pills, dense 2-col mobile / 5-col desktop product grid, stock badges, out-of-stock states, `+ ADD` / `- qty +` steppers respecting stock limits.
- **Cart Drawer & Excel Export**: Free delivery progress bar (free above ₹199), grand total calculation, and **Export Cart to Excel (`.xlsx`)**.
- **Checkout (COD + WhatsApp + Excel Link)**: Saves order to Firestore (`GK-XXXX`), atomically decrements stock via Firestore transaction, saves recent order ID in `localStorage`, and opens a pre-filled WhatsApp message to the owner including a **1-Click Excel Download URL** (`/export/[orderId]`).
- **Live Order Tracking (`/track`)**: Recent orders from `localStorage`, search by Order ID or 10-digit phone number, and real-time 4-step progress tracker powered by Firestore `onSnapshot`.
- **1-Click Excel Route (`/export/[orderId]`)**: Automatically downloads `Ganesh_Kirana_Order_<orderId>.xlsx` when opened from WhatsApp and shows a printable receipt summary with a manual download button.
- **Owner Admin Dashboard (`/admin`)**: Protected by Firebase Email/Password Auth. Real-time incoming order feed with sound alert, status updates, per-order Excel download, **Export All Today's Orders (`.xlsx`)**, full product CRUD, quick In Stock / Out of Stock toggle, and one-click sample product seeding.

> **Demo Mode Built-In:** If `.env.local` is not configured yet, the app automatically runs in local Demo Mode using `localStorage` and 20 seeded everyday kirana items so you can test every flow immediately.

---

## 1. Local Development

```bash
npm install
cp .env.local.example .env.local
# Fill in your Firebase config & owner WhatsApp number (optional for Demo Mode)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 2. Free Firebase Setup (Spark Plan)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project (free **Spark** plan).
2. **Add a Web App** (click `</>` icon), copy the `firebaseConfig` values into `.env.local`.
3. **Enable Firestore Database**:
   - Go to **Build → Firestore Database → Create database** (choose a nearby region like `asia-south1`).
   - Open the **Rules** tab, paste the contents of `firestore.rules`, and click **Publish**.
4. **Enable Admin Authentication**:
   - Go to **Build → Authentication → Get started**.
   - Under **Sign-in method**, enable **Email/Password**.
   - Go to the **Users** tab → **Add user** and create your shop owner login (email + password).
5. **Seed Initial Products**:
   - Visit `/admin`, sign in with your owner account, switch to the **Inventory** tab, and click **Load Sample Items** (or add products manually).

---

## 3. Deploy for Free on Vercel

1. Push this project to a GitHub repository.
2. Go to [Vercel](https://vercel.com/) → **Add New → Project** → import your repo.
3. Under **Environment Variables**, add every key from `.env.local.example`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_OWNER_WHATSAPP_NUMBER` (e.g., `919876543210`)
4. Click **Deploy**. Your app will be live on a free `*.vercel.app` domain with HTTPS!
5. Add your Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains** if prompted.

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                  # Customer Storefront
│   ├── track/page.tsx            # Live Order Tracking
│   ├── export/[orderId]/page.tsx # 1-Click Excel Download Route
│   ├── admin/page.tsx            # Owner Admin Dashboard
│   ├── layout.tsx                # Root Layout + CartProvider
│   └── globals.css               # Tailwind & theme styles
├── components/
│   ├── Header.tsx
│   ├── CategoryPills.tsx
│   ├── ProductCard.tsx
│   ├── ProductImage.tsx
│   ├── CartDrawer.tsx
│   ├── CheckoutModal.tsx
│   ├── OrderTrackerTimeline.tsx
│   ├── StatusBadge.tsx
│   ├── DemoBanner.tsx
│   └── admin/
│       └── ProductFormModal.tsx
├── context/
│   └── CartContext.tsx
├── lib/
│   ├── firebase.ts               # Firebase init & config check
│   ├── store.ts                  # Firestore + Demo Mode CRUD & transactions
│   ├── excel.ts                  # SheetJS (.xlsx) export helpers
│   ├── seedData.ts               # 20 everyday kirana sample items
│   └── utils.ts                  # INR formatting, WhatsApp URL, helpers
└── types/
    └── index.ts                  # Shared TypeScript interfaces
firestore.rules                   # Firestore security rules
.env.local.example                # Environment variables template
```
