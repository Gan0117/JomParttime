# JomParttime — 1m 50s Demo Video Script & Recording Workflow

**Product:** JomParttime — *"Your Work. Your Word. Your Reputation."*  
**Live URL:** `https://jom-parttime.vercel.app`  
**Target Duration:** **1 min 50 sec (110 seconds)**  
**Speaking Pace:** **90 WPM** (~163 words total — calm, clear, zero rushing)  
**Split:** **Part 1 (P1: `0:00 – 0:55`, 81 words)** + **Part 2 (P2: `0:55 – 1:50`, 82 words)**

---

## 1. Recording Standards (Keep Both Clips Matching)

- **Screen Resolution:** `1920 × 1080` (16:9), Chrome at `100%` zoom.
- **Clean Browser:** Hide bookmarks bar (`Ctrl+Shift+B`), close unrelated tabs, mute desktop notifications.
- **No Typing Passwords on Camera:** Pre-login in tabs before hitting Record.
- **Audio:** Record voiceover in a quiet room at a steady **90 WPM** with a ~0.5s pause between beats.
- **Stitching:** Join Part 1 and Part 2 at `0:55` with a `0.3s` cross-dissolve, add crisp captions (optional), and optional lo-fi background music at `-22 dB`.

---

## 2. Pre-Recording Setup (5 Minutes Before Recording)

### A. Reset Demo State (Run Once by P1)
```sh
npx prisma db seed
```
Verify on Vercel: `ILMU_USE_MOCK` is **unset / `false`**, `GOOGLE_API_KEY` is set, and `MODERATOR_EMAILS` includes `demo-employer@jomparttime.my`.

### B. Demo Accounts
| Role | Email | Password | Key URL |
| :--- | :--- | :--- | :--- |
| **Demo Worker** | `demo-worker@jomparttime.my` | `DemoWorker123!` | `/dashboard`, `/profile`, `/bot`, `/calendar`, `/attendance` |
| **Demo Employer / PIC** | `demo-employer@jomparttime.my` | `DemoEmployer123!` | `/employer/jobs`, `/employer/jobs/[id]/attendance`, `/reviews` |
| **Public Passport (Incognito)** | *(No login)* | — | `https://jom-parttime.vercel.app/passport/public/demo-aina-sofea` |

### C. Pre-Staged Browser Tabs
- **P1 Tabs Ready Before Record:**
  1. Tab 1: `https://jom-parttime.vercel.app/` (Landing Page)
  2. Tab 2: `/profile` (logged in as `demo-worker`, ComCard image ready to select)
  3. Tab 3: Telegram Desktop open to `@JomParttimeBot` + Tab 4: `/bot` + Tab 5: `/calendar`
  4. Tab 6 (or phone screen recording): `/attendance` → *Mid Valley Megamall Event Crew*
- **P2 Tabs Ready Before Record:**
  1. Window A (`demo-worker`): Tab 1 `/marketplace`, Tab 2 `/passport`
  2. Window B (`demo-employer` in separate Chrome profile): Tab 1 `/employer/jobs`, Tab 2 `/employer/jobs/[id]/attendance` (*Pavilion KL Pop-Up Crew*), Tab 3 `/reviews`
  3. Window C (Incognito): `/passport/public/demo-aina-sofea`

---

## 3. PART 1 — P1 (You) | `0:00 – 0:55` (55s · 81 words)

### Beat 1 — Hook & Landing Page (`0:00 – 0:14` · 14s · 20 words)
- **Click Workflow:**
  1. Start on `https://jom-parttime.vercel.app/`.
  2. Hold 2 seconds on the hero (*"Your Work. Your Word. Your Reputation."*).
  3. Smoothly scroll down to reveal the obsidian 4-step showcase card (`Discover → Capture → Verify → Passport`).
- **Spoken Script:**
  > "Malaysian students find part-time shifts across messy WhatsApp and Telegram chats—leading to double-bookings, disputed hours, and zero portable work reputation."

---

### Beat 2 — ComCard AI Onboarding (`0:14 – 0:27` · 13s · 20 words)
- **Click Workflow:**
  1. Switch to `/profile` (logged in as `demo-worker`).
  2. Select/upload ComCard image → click **`Parse ComCard with ILMU AI`** *(cut out any wait > 2s in editing so it feels snappy)*.
  3. Briefly highlight the `#eef2ff` **"Extracted by ILMU AI — Review & Confirm"** preview showing extracted skills & languages.
  4. Click **`Confirm & Save to Profile`** (green toast confirms save).
- **Spoken Script:**
  > "Meet JomParttime, powered by YTL ILMU AI. Workers upload a ComCard, ILMU extracts skills and languages, and humans always confirm."

---

### Beat 3 — `@JomParttimeBot` & Conflict-Free Calendar (`0:27 – 0:42` · 15s · 22 words)
- **Click Workflow:**
  1. Show Telegram `@JomParttimeBot` receiving a Manglish multi-day message (e.g., `"11-14 Dec 10am-10pm @SKS city mall RM150/day"` or `"esok 2pm-9pm Bukit Bintang confirm ah RM15/hr"`) and replying with the structured summary + **`Review & Confirm in JomParttime`** button.
  2. Cut to `/bot` → show the consolidated capture card → briefly click **`Edit`** or **`Confirm`** → switch to `/calendar`.
  3. On `/calendar`, show both **`Marketplace`** and **`External Chat`** shifts together, hover/highlight a conflict badge, and hover the **`Export .ics`** pill button.
- **Spoken Script:**
  > "Got a Manglish shift on Telegram? Forward it to JomParttime Bot. ILMU parses multi-day dates, pay, and venues into one conflict-free calendar."

---

### Beat 4 — Compulsory Live Camera Attendance & Server Watermark (`0:42 – 0:55` · 13s · 19 words)
- **Click Workflow:**
  1. Open `/attendance` → click *Mid Valley Megamall Event Crew*.
  2. Show the obsidian live camera viewfinder (visibly **no gallery upload button**), tap the circular shutter button to capture Check-In.
  3. Show the resulting **server-watermarked photo** clearly displaying `JOMPARTTIME ATTENDANCE EVIDENCE`, Worker Name, MYT Server Timestamp, Venue, Device-Reported GPS, and SHA-256 hash.
- **Spoken Script:**
  > "On shift day, live-camera check-in and check-out burn server timestamps, GPS, and SHA-256 watermarks—building trust without automated FFK bans."

---

## 4. PART 2 — P2 (Teammate) | `0:55 – 1:50` (55s · 82 words)

### Beat 5 — Marketplace, Live Conflict Warning & Employer Acceptance (`0:55 – 1:12` · 17s · 25 words)
- **Click Workflow:**
  1. In Window A (`demo-worker`), open `/marketplace` → briefly show Malaysian shift cards & filters.
  2. Click *One Utama Fashion Roadshow Promoter* (tomorrow `13:00–20:00`) → pause 2 seconds on the red **Calendar Conflict Warning** banner showing overlap with Mid Valley.
  3. Switch to *Suria KLCC Brand Ambassador* → click **`Apply for Shift`**.
  4. Cut to Window B (`demo-employer`) on `/employer/jobs` → open *Mid Valley Megamall Event Crew* applicants → highlight `Marcus Lim`'s ComCard/Passport link & **`WhatsApp (wa.me)`** button → click **`Accept`**.
- **Spoken Script:**
  > "In the Marketplace, workers filter Malaysian shifts and get instant conflict warnings before applying. Employers inspect ComCards, message on WhatsApp, and accept applicants in seconds."

---

### Beat 6 — PIC Attendance Verification & Bidirectional Reviews (`1:12 – 1:28` · 16s · 24 words)
- **Click Workflow:**
  1. In Window B (`demo-employer`), open `/employer/jobs/[id]/attendance` for *Pavilion KL Weekend Pop-Up Crew*.
  2. Show watermarked attendance evidence & `8.00 hrs` → click **`Verify Attendance`** (status turns emerald `VERIFIED`).
  3. Click **`Reviews`** (`/reviews`) → open the unlocked review modal → select **5 stars**, tap **`Punctual`** + **`Zero FFK`** tags → click **`Submit Review`** (briefly flash a received `Prompt Payment` review card).
- **Spoken Script:**
  > "After check-out, PICs verify watermarked attendance evidence directly. Completed shifts unlock fair, two-way reviews with endorsement tags like Punctual, Zero FFK, and Prompt Payment."

---

### Beat 7 — Privacy-First Public Work Passport (`1:28 – 1:42` · 14s · 21 words)
- **Click Workflow:**
  1. In Window A (`demo-worker`), briefly show `/passport` privacy switches (`Public Passport`, `Show Skills`, `Show Reviews`, `Show History`) and click **`Copy Share Link`**.
  2. Switch to Incognito Window C (`/passport/public/demo-aina-sofea`) — no login required!
  3. Smooth scroll over the obsidian header (`3` verified shifts, `22.5 hrs`, `4.7★`), endorsement tags, monthly hours chart, and Experience Network.
- **Spoken Script:**
  > "Every verified shift updates a privacy-first Public Work Passport—showcasing verified hours, ratings, and skills while hiding phone numbers, GPS, and photos."

---

### Beat 8 — Pilot Proof & Closing End Card (`1:42 – 1:50` · 8s · 12 words + 2s hold)
- **Click Workflow:**
  1. Show a quick 3-second slide/overlay with 1–2 real pilot photos (watermarked check-in photo + friend/PIC quote).
  2. Fade into clean white/obsidian end card: **JomParttime** logo · `jom-parttime.vercel.app` · *"Your Work. Your Word. Your Reputation."* (hold 2 seconds).
- **Spoken Script:**
  > "Piloted with Malaysian students and PICs. JomParttime—Your Work. Your Word. Your Reputation."

---

## 5. Final Edit & Export Checklist

- [ ] Total duration between **1:45 and 1:55** (strictly under the 2:00 hackathon cap).
- [ ] Exported as **1080p MP4 (H.264, 30fps)**.
- [ ] Voiceover volume clear and balanced between P1 and P2 clips; BGM ducked to `-22 dB`.
- [ ] Sensitive keys/personal phone numbers/emails not accidentally visible in browser bars or Telegram sidebar.
- [ ] Final submission bundle ready: **Live Vercel URL** + **Public GitHub Repo** + **Demo Video** + **One-liner & Proof of Use**.
