# ⚡ FX APEX Ultra v4 — ICT/SMC AI Forex Bot

A professional AI-powered forex signal bot with full **ICT (Inner Circle Trader)** and **SMC (Smart Money Concepts)** strategy engine. Runs entirely in the browser — no server required. Deploy free on **GitHub Pages** in 2 minutes.

## 🚀 Features

- **📐 Market Structure** — BOS (Break of Structure), CHoCH (Change of Character), HH/HL/LH/LL tracking
- **🟧 Order Block Detection** — Bullish & bearish OBs with live chart zone overlay
- **💧 Liquidity Analysis** — BSL/SSL pool tracking, stop hunt & sweep detection
- **🌊 Order Flow Engine** — Delta, Fair Value Gaps (FVG), displacement candle analysis
- **⏰ ICT Kill Zone Filter** — London (08–10 UTC), NY (13–15 UTC), Asia (00–03 UTC)
- **📊 TradingView One-Click Sync** — Load any of 28 pairs live in TradingView instantly
- **🌐 Chrome Native Integration** — PWA install, push notifications, background service worker
- **🧠 AI Chat** — Claude-powered ICT/SMC analyst with web search for live market context
- **28 Pairs** — USD, GBP, JPY, EUR, AUD, GOLD focus
- **85%+ Win Rate** target signals with Entry / Stop Loss / Take Profit / R:R

---

## 📁 Files

```
fxapex-ultra-v4/
├── index.html      ← Main app shell (UI, layout, screens)
├── app.js          ← All bot logic (ICT engine, price feed, charts, AI)
├── sw.js           ← Service worker (offline cache, push notifications)
├── manifest.json   ← PWA manifest (install as app, icons, shortcuts)
└── README.md       ← This file
```

---

## 🌐 Deploy on GitHub Pages (Free Hosting)

### Step 1 — Create GitHub Repo
1. Go to [github.com](https://github.com) → **New repository**
2. Name it `fxapex-ultra` (or anything you like)
3. Set to **Public**
4. Click **Create repository**

### Step 2 — Upload Files
1. Click **Add file → Upload files**
2. Drag all 4 files (`index.html`, `app.js`, `sw.js`, `manifest.json`) into the upload area
3. Click **Commit changes**

### Step 3 — Enable GitHub Pages
1. Go to **Settings** tab of your repo
2. Scroll to **Pages** (left sidebar)
3. Under **Source**, select **Deploy from a branch**
4. Branch: **main**, folder: **/ (root)**
5. Click **Save**

### Step 4 — Your Live URL
After ~60 seconds your bot will be live at:
```
https://YOUR-USERNAME.github.io/fxapex-ultra/
```

---

## 📱 Install as Mobile App (PWA)

Once deployed on GitHub Pages:

**Android (Chrome):**
- Open your GitHub Pages URL in Chrome
- Tap the **Install App** banner at the top, OR
- Tap Chrome menu (⋮) → "Add to Home Screen"

**iOS (Safari):**
- Open your GitHub Pages URL in Safari
- Tap **Share ↑** → **"Add to Home Screen"** → **Add**

---

## 🔔 Enable Push Notifications

1. Open the app → tap **🌐 Chrome** tab
2. Tap **Enable Push Notifications**
3. Allow Chrome permission when prompted
4. Press **▶ START** — signals now fire as native notifications

---

## 🤖 AI Chat Setup

The AI chat uses the **Anthropic Claude API**. The app connects to `api.anthropic.com/v1/messages` directly from the browser.

> **Note:** For security in production, proxy API calls through your own backend rather than calling Anthropic directly from the browser.

---

## 📊 TradingView Sync

1. Tap **📊 TV SYNC** button in the top nav
2. Chart loads instantly for your selected pair
3. Switch pairs and timeframes — chart auto-updates
4. Copy Pine Script from signals to plot Entry/SL/TP on your chart

---

## ⚙️ ICT/SMC Strategy Engine

The bot implements 5 pure-JavaScript ICT detectors (no external dependencies):

| Strategy | What it detects |
|---|---|
| Market Structure | Swing highs/lows, HH/HL/LH/LL, BOS, CHoCH |
| Order Blocks | Last opposing candle before institutional move |
| Liquidity | BSL/SSL pools, sweeps, equal highs/lows |
| Order Flow | Delta, FVGs, displacement candles |
| Kill Zones | London/NY/Asia open windows |

Signals require **≥4 confluence factors** and confidence **≥62%** to fire.

---

## ⚠️ Disclaimer

This is a **demonstration/educational tool**. Signals are generated from simulated price data for learning ICT/SMC concepts. **Do not trade real money based on these signals.** Always use a demo account and consult a licensed financial advisor.

---

## 🛠️ Local Development

No build tools required — pure HTML/CSS/JS.

```bash
# Clone your repo
git clone https://github.com/YOUR-USERNAME/fxapex-ultra.git
cd fxapex-ultra

# Serve locally (Python)
python3 -m http.server 8080

# OR with Node.js
npx serve .
```

Open `http://localhost:8080` in Chrome.

> **Important:** Service workers require `localhost` or `https://`. Opening `index.html` directly as a file (`file://`) will disable PWA features.

---

**FX APEX Ultra v4** — ICT/SMC · TradingView Sync · Chrome Native · 85%+
