# Cal Equestrian Lesson Scheduler

A when2meet-style scheduler for the Cal Equestrian Team at UC Berkeley. Members open the site, color in the times they are free each week, and can return to update them anytime. Admins set the coach's hours, view a heatmap of member availability, generate optimal lesson groups with the pairing engine, and download schedules as CSV.

Live site: **https://isabelleqian.github.io/cal-equestrian-scheduler/**

---

## How the pairing works

- A lesson is 1 hour and can start on any half hour.
- Everyone in a group must be free for a 3-hour block: 1 hour of travel before, the lesson hour, and 1 hour of travel after. The grid covers 7:30 AM to 5:00 PM, so the earliest lesson is 8:30 to 9:30 AM and the latest is 3:00 to 4:00 PM.
- The coach only needs to be free for the lesson hour itself.
- Each group has exactly 1 driver and 1 to 3 non-drivers (4 people max per car).
- Each member, driver or not, gets at most one lesson per week.
- The coach teaches one group at a time, so lessons never overlap.
- Options are ranked by most members placed, then by fewest lessons (fuller groups). Anyone who could not be placed is listed with a reason.

The site is 100% free to run: hosted on **GitHub Pages** with live persistence via a **Google Sheet** in the club's Google Drive. It **never pauses or deactivates**.

---

## Setup (about 2 minutes, one time)

### 1. Create your club Google Sheet
1. Open [Google Sheets](https://sheets.new) while signed into your club Google account.
2. Name the spreadsheet: `Cal Equestrian Lesson Scheduler`.

### 2. Add the backend script
1. In the Google Sheet top menu, click **Extensions** → **Apps Script**.
2. Delete any code in the editor, copy the entire contents of [`google-apps-script/Code.gs`](google-apps-script/Code.gs), and paste it in.
3. Click the **Save** (disk) icon.

### 3. Deploy as a Web App
1. Click **Deploy** (top right) → **New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` (allows team members to submit availability from the website)
4. Click **Deploy**, authorize permissions, and copy the **Web app URL** (ends in `/exec`).

### 4. Connect to your site
Open your scheduler site:
1. Go to **Admin** → **Google Sheet Settings**.
2. Paste the Web app URL and click **Save URL**.
3. Click **Test Connection** to confirm!

*(Optional for developers)*: You can also add `VITE_GOOGLE_SCRIPT_URL` under GitHub repository **Settings** → **Secrets and variables** → **Actions** → **Variables** so it is automatically baked into builds.

---

## Using the site

### Members
- **My schedule**: enter your name, email, and whether you can drive teammates. Click or drag to color the times you are free each week (drag works on phones too). Click **Save availability**.
- Returning members: simply enter your email or open the page; your saved schedule and details load automatically.

### Officers & Admins
- **Roster**: view all drivers and non-drivers, who has submitted, and total hours. Add new members, toggle driver status, or remove members.
- **Coach hours**: paint the coach's available times.
- **Heatmap**: visual heatmap showing how many people are free in each half hour, with coach hours outlined in gold. Hover over any block to see member names. Below it, a table lists all valid lesson slots.
- **Pairings**: click **Generate pairing options** to get ranked options. Inspect groups, edit assignments by hand, or **Download CSV**.
- **Saved results**: view all saved pairing options, mark the active one as chosen, or download CSV.
- **New semester**: type RESET to clear member slots and coach hours for a fresh semester while preserving names and emails.
- **Google Sheet Settings**: check connection status, test connectivity, or change the connected Google Sheet.

---

## For developers

```bash
npm install
npm run dev                  # http://localhost:5173/cal-equestrian-scheduler/
npm test                     # pairing engine unit tests (Vitest)
npm run build                # production build into dist/
```

Project layout:
- `src/lib/pairing.ts`: the pairing engine (pure TypeScript, zero network dependencies).
- `src/lib/pairing.test.ts`: 19 unit tests for the travel buffer, driver caps, non-overlap, coach constraints, and ranking.
- `src/lib/api.ts`: client for fetching and updating the Google Sheets backend (with local browser fallback).
- `src/components/Grid.tsx`: the paintable weekly grid.
- `google-apps-script/Code.gs`: the Google Apps Script backend that connects to Google Sheets.
- `.github/workflows/deploy.yml`: builds and deploys to GitHub Pages on every push to `main`.
