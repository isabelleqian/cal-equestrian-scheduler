# Cal Equestrian Google Sheets Backend

This folder contains the Google Apps Script backend for the Cal Equestrian Lesson Scheduler. It connects your website to a Google Sheet in your Google Drive.

### Why Google Sheets?
- **Never pauses**: Unlike free database services (like Supabase) that pause after 7 days of inactivity, Google Sheets is permanent and free forever.
- **Easy Handover**: Future officers don't need to know SQL, API keys, or database servers. When leadership changes, you just share or transfer the Google Sheet in Google Drive.
- **Direct Access**: Officers can view or edit the raw member spreadsheet directly in Google Sheets anytime.

---

## 2-Minute Setup Instructions

### 1. Create a Google Sheet
1. Open [Google Sheets](https://sheets.new) while signed into your club Google account (or your Berkeley Google account).
2. Name the spreadsheet: **Cal Equestrian Lesson Scheduler**.

### 2. Add the Script
1. In the Google Sheet top menu, click **Extensions** → **Apps Script**.
2. Select everything in the script editor and delete it.
3. Open `Code.gs` from this folder, copy all the code, and paste it into the Apps Script editor.
4. Click the **Save** (disk) icon or press `Cmd + S`.

### 3. Deploy as a Web App
1. Click the blue **Deploy** button (top right) → **New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Fill out the fields:
   - **Description**: `Cal Equestrian Scheduler Backend`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` *(Crucial: allows team members to submit availability from the website without needing a login)*
4. Click **Deploy**.
5. Google will ask you to authorize access:
   - Click **Authorize access**.
   - Pick your Google account.
   - If you see "Google hasn't verified this app", click **Advanced** (at the bottom) → **Go to Untitled project (unsafe)** → **Allow**.
6. Copy the **Web app URL** (it looks like `https://script.google.com/macros/s/.../exec`).

### 4. Connect to Your Scheduler Website
You have two easy ways to connect:
- **In the Website**: Open the site, go to **Admin** → **Settings**, and paste your Web app URL. It saves immediately!
- **Or in GitHub Secrets / Variables**: In your GitHub repository, go to **Settings** → **Secrets and variables** → **Actions** → **Variables**, and add a variable named `VITE_GOOGLE_SCRIPT_URL` with your Web app URL.

That's it! Your scheduler is now permanently live and will never pause.
