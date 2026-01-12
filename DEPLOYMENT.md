# Deployment Guide - GitHub & Vercel

## 📦 Schritt 1: GitHub Repository erstellen

### Option A: Via GitHub Website (Empfohlen)

1. **Gehe zu [github.com](https://github.com) und erstelle ein neues Repository:**
   - Klicke auf "New repository"
   - Repository Name: z.B. ``
   - Beschreibung: "SaaS Dashboard Prototyp mit Real-time Crypto Daten"
   - Wähle **Public** (oder Private, wenn du willst)
   - **WICHTIG:** Füge KEINE README, .gitignore oder License hinzu (haben wir schon)
   - Klicke auf "Create repository"

2. **Verbinde dein lokales Repository mit GitHub:**
   ```bash
   git remote add origin https://github.com/DEIN-USERNAME/DEIN-REPO-NAME.git
   git branch -M main
   git push -u origin main
   ```

### Option B: Via GitHub CLI (falls installiert)

```bash
gh repo create saas-dashboard-prototyp --public --source=. --remote=origin --push
```

---

## 🚀 Schritt 2: Vercel Deployment

### Option A: Via Vercel Website (Empfohlen)

1. **Gehe zu [vercel.com](https://vercel.com)**
   - Melde dich mit GitHub an (empfohlen) oder erstelle ein Konto
   - Klicke auf "Add New Project"

2. **Importiere dein GitHub Repository:**
   - Wähle dein Repository aus der Liste
   - Klicke auf "Import"

3. **Konfiguration:**
   - **Framework Preset:** Next.js (wird automatisch erkannt)
   - **Root Directory:** `./` (Standard)
   - **Build Command:** `npm run build` (Standard)
   - **Output Directory:** `.next` (Standard)
   - **Install Command:** `npm install` (Standard)

4. **Environment Variables (Optional):**
   Falls du Supabase oder OpenWeatherMap nutzen willst, füge diese hinzu:
   - `NEXT_PUBLIC_SUPABASE_URL` (falls Supabase verwendet wird)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (falls Supabase verwendet wird)
   - `OPENWEATHER_API_KEY` (falls Wetter-Daten verwendet werden)
   
   **Hinweis:** Das Dashboard funktioniert auch OHNE diese Variablen!

5. **Deploy:**
   - Klicke auf "Deploy"
   - Warte ca. 2-3 Minuten
   - Fertig! 🎉

### Option B: Via Vercel CLI

```bash
# Installiere Vercel CLI
npm i -g vercel

# Deploy
vercel

# Für Production
vercel --prod
```

---

## ✅ Nach dem Deployment

1. **Deine App ist live!** Du bekommst eine URL wie: `https://dein-projekt.vercel.app`

2. **Automatische Deployments:**
   - Jeder Push zu `main` Branch deployt automatisch
   - Pull Requests bekommen Preview-Deployments

3. **Custom Domain (Optional):**
   - In Vercel Dashboard → Settings → Domains
   - Füge deine eigene Domain hinzu

---

## 🔧 Troubleshooting

### Problem: Build schlägt fehl
- Prüfe die Build-Logs in Vercel
- Stelle sicher, dass alle Dependencies in `package.json` sind
- Prüfe TypeScript-Fehler lokal: `npm run build`

### Problem: API Routes funktionieren nicht
- Prüfe die Vercel Function Logs
- Stelle sicher, dass die API Routes korrekt sind
- CoinGecko API hat Rate Limits (kostenlos: 10-50 calls/min)

### Problem: Environment Variables
- Prüfe in Vercel Dashboard → Settings → Environment Variables
- Stelle sicher, dass sie für "Production" gesetzt sind

---

## 📝 Nächste Schritte

- ✅ Repository auf GitHub
- ✅ Deployed auf Vercel
- ✅ Live URL teilen
- 🎨 Optional: Custom Domain
- 📊 Optional: Analytics hinzufügen

---

**Viel Erfolg! 🚀**
