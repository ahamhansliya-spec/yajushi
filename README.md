# For Yajushi — New Year 2027 3D Proposal Island

A simple, romantic 3D website made with **Vite + Three.js**. No backend, no login, and ready to publish for free.

---

## 1. How to run it on your computer

1. Make sure **Node.js** is installed (download the LTS version from https://nodejs.org/).
2. Open a terminal inside this folder (`yajushi`) and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open the link it prints (usually `http://localhost:5173`).
4. To **skip the countdown while testing**, add `?preview=1` to the end of the link:
   ```
   http://localhost:5173/?preview=1
   ```

---

## 2. How to edit text (names, captions, proposal line, wish)

Open **`src/config.js`**. Every single word in the site is in that one file:
- `targetDate` — set to `2027-01-01T00:00:00+05:30` (midnight in India).
- `playerName` / `partnerName` — `"Yajushi"` and `"Aham"`.
- `dockWelcomeText` — the wooden dock arch sign.
- `danceSignText` — the neon dance floor sign.
- `proposalQuestion`, `yesButton`, `timeButton`, `yesMessage`, `timeMessage`.
- `photos` and `videos` — the titles, captions, and file names.

---

## 3. How to add your photos, videos, and songs

Drop your files into these folders (pretty placeholders show until you add them):

- **Music:**
  - `public/assets/music/background.mp3` (loops throughout the island)
  - `public/assets/music/proposal.mp3` (starts the exact second Aham pulls out the bouquet)
- **Photos (JPG or PNG):**
  - `public/assets/photos/photo1.jpg`
  - `public/assets/photos/photo2.jpg`
  - `public/assets/photos/photo3.jpg`
  - `public/assets/photos/photo4.jpg`
- **Videos (MP4, H.264):**
  - `public/assets/videos/video1.mp4`

### Converting iPhone HEIC photos & MOV videos
- **HEIC → JPG:** On iPhone/Mac, open the photo and use **Share → Export / Save as JPEG** (or use a free converter like CloudConvert).
- **MOV → MP4 (H.264):** Use **HandBrake** (free) or `ffmpeg`:
  ```bash
  ffmpeg -i input.mov -vcodec libx264 -crf 28 -vf "scale='min(720,iw)':-2" -acodec aac -b:a 128k video1.mp4
  ```
  Keeping videos under ~10–15 MB makes them load fast on mobile data!

---

## 4. How to test on your phone

When `npm run dev` is running on your laptop, make sure your phone is on the **same Wi-Fi**, then open the **Network** URL printed in the terminal (e.g. `http://192.168.1.x:5173/?preview=1`).

---

## 5. How to publish it for free and get a link

### Option A: Vercel (easiest)
1. Push this folder to a private or public GitHub repository.
2. Go to https://vercel.com, click **Add New Project**, and import the repository.
3. Vercel automatically detects **Vite** and gives you a free `https://...vercel.app` link to send to Yajushi.

### Option B: Netlify
1. Run `npm run build` to create the `dist` folder.
2. Drag and drop the `dist` folder onto https://app.netlify.com/drop.
3. Copy the free link it gives you!

The site already includes a `<meta name="robots" content="noindex">` tag so search engines will not list it.

---

## 6. How to add your New Year note later

1. Open **`src/config.js`**.
2. Find the line:
   ```js
   newYearNote: '',
   ```
3. Paste your message inside the quotes (you can use backticks `` `...` `` for multiple lines).
   - While it is empty (`''`), the envelope stays completely hidden.
   - Once it has text, a **`💌 A letter for you`** envelope automatically appears after the bouquet scene!
4. Run `npm run build` (or push to GitHub so Vercel/Netlify auto-updates) to publish the updated site.
