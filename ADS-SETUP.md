# Turning on ads for apex-rush-c6fb0.web.app

The game is already wired for ads on your website (CrazyGames and Poki builds are unchanged):

- **Banner** at the bottom of the main menu (and one on the finish screen).
- **Full-screen video ad** on every 3rd retry of the same track (Google decides whether one actually plays; if nothing plays within 4 seconds the race just restarts).

They stay switched off until Google gives you the codes below. AdSense accounts must be opened by someone 18 or older (a parent, if needed).

## Steps

1. **Sign up** at https://adsense.google.com with the adult's Google account. Add the site `apex-rush-c6fb0.web.app`.
2. **ads.txt**: AdSense shows a line like `google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0`. Create `firebase/public/ads.txt` containing exactly that line.
3. **Site verification**: choose the "AdSense code snippet" option. You don't need to paste it anywhere manually. Fill in `client` in step 6 first and deploy; the game loads that script.
4. Wait for approval (a few days to a couple of weeks).
5. **Create ad units**: Ads → By ad unit → Display ads → make one called "Menu banner" (and optionally "Finish banner"). Copy each `data-ad-slot` number.
6. **Video ads**: in AdSense, request access to **H5 Games Ads** (Ads → H5 games). Then edit `firebase/public/ads-config.js`:
   ```js
   window.APEX_ADSENSE = { client: 'ca-pub-YOURNUMBER', menuSlot: 'MENU_SLOT', finishSlot: 'FINISH_SLOT', video: true, test: false };
   ```
   Set `test: true` first if you want to see Google's sample ads while checking.
7. **Privacy message** (needed for players in Europe/UK): AdSense → Privacy & messaging → create a GDPR message for the site.
8. Deploy from the `firebase` folder: `firebase deploy --only hosting`.
