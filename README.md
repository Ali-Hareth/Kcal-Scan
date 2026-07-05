# KcalScan 📸🥗

AI-driven kalorikalkylator som PWA. Fota din mat — Claude uppskattar kalorier och makros. Allt sparas lokalt i din webbläsare.

## Kom igång

```bash
# 1. Installera dependencies
npm install

# 2. Lägg in din Anthropic API-nyckel
cp .env.local.example .env.local
# ...och fyll i ANTHROPIC_API_KEY i .env.local

# 3. Kör
npm run dev
```

Öppna http://localhost:3000 (på mobil: besök din dators IP på samma nätverk, t.ex. `http://192.168.1.x:3000`).

## Deploy på Vercel

```bash
npx vercel
```

Lägg till `ANTHROPIC_API_KEY` som environment variable i Vercel-projektets inställningar. Inget annat behövs — API-nyckeln exponeras aldrig client-side (allt går via `/api/analyze`).

## Installera på hemskärmen (PWA)

- **iOS Safari:** Dela → "Lägg till på hemskärmen"
- **Android Chrome:** Meny → "Installera app"

## Funktioner

- 📸 **Fota mat** — bilden komprimeras client-side och analyseras av Claude (`claude-sonnet-4-5-20250929`), som returnerar namn, portion, kalorier, protein/kolhydrater/fett + konfidens
- 🎚️ **Justera innan spar** — dra i portionsslidern (makros skalas om) eller skriv över kalorierna direkt
- ✏️ **Manuellt flöde** — snabbval-chips (äpple, banan, kaffe …) eller eget, bara kalorier är obligatoriskt
- 📋 **Dagens logg** — poster med detaljvy, X för att ta bort
- 📊 **Dagsöversikt** — näringsdeklarations-etikett med kcal, makros, mål och balans
- ⬅️➡️ **Datumbläddring** — kika på tidigare dagar
- 🧭 **Onboarding + profil** — TDEE beräknas med Mifflin-St Jeor, justerbart kalorimål (underskott/bibehåll/överskott)
- 🩻 **Kropp (3D)** — wireframe-figur i Three.js vars bålvolym följer 7-dagars energibalans (max ±15 % från baseline, hård nedre gräns vid BMI 18,5), plus BMI och trend
- ⚖️ **Viktloggning** — en post per dag, egen SVG-linjegraf i appens linjestil
- 👟 **Aktivitetsskanning** — skärmdump från Hälsa-appen läses av via `/api/analyze-activity` (steg, distans, aktiva kalorier) och räknas in i energibalansen
- 💾 **localStorage** — måltider per datum via `MealStorage`-interfacet i `lib/storage.ts`; profil, viktlogg och aktivitetslogg i `lib/profile.ts`. Allt lätt att byta mot en riktig databas senare

## Struktur

```
app/
  page.tsx                       # Flikar (IDAG/KROPP/VIKT), onboarding-gate, flödeslogik
  layout.tsx                     # Metadata, PWA-manifest, typografi (Archivo Black + IBM Plex Sans)
  api/analyze/route.ts           # Måltidsanalys via Anthropic API (server-side)
  api/analyze-activity/route.ts  # Avläsning av Hälsa-skärmdumpar (server-side)
components/
  Onboarding.tsx        # Svepbara introskärmar med SVG-linjeillustrationer
  ProfileSetup.tsx      # Profilformulär + TDEE/målberäkning
  BodyViz.tsx           # Three.js wireframe-figur styrd av energibalans
  WeightForm.tsx        # Viktloggning (en post per dag)
  WeightChart.tsx       # Egen SVG-linjegraf
  ActivityScan.tsx      # Skärmdumpsskanning + bekräftelsekort
  TabNav.tsx            # Bottom-nav IDAG/KROPP/VIKT
  CameraCapture.tsx     # Scanner-knapp + <input capture="environment">
  AnalyzeResultCard.tsx # AI-resultat med justerbar portion/kalorier
  ManualEntry.tsx       # Snabbformulär med quick-add-chips
  LogList.tsx           # Dagens poster med detaljer & radering
  DaySummary.tsx        # Näringsdeklarations-etikett med mål & balans
  Fab.tsx               # Snabbknapp med meny
lib/
  storage.ts            # MealStorage-interface + localStorage-implementation
  profile.ts            # Profil, TDEE (Mifflin-St Jeor), viktlogg, aktivitetslogg, energibalans
  image.ts              # Client-side bildkomprimering
  types.ts              # Delade typer
  quickAdd.ts           # Snabbvalsdata
public/
  manifest.json, sw.js, icons/  # PWA
```
# Kcal-Scan
