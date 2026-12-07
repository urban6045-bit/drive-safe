# DriveSafe

A mobile web app that scores your driving live using your phone's GPS and motion sensors.

## Features
- Start Trip / End Trip with a 30-second calibration period
- Live safe driving score (0-100), last-5-minutes average, whole-trip average
- Green (80+), Yellow (60-79), Red (below 60) rating
- Detects hard braking, hard starts, sharp turns, jolts and speeding
- Route trace map coloured by safety level
- Trip history saved on the device (localStorage)
- "Try a simulated drive" mode for testing without driving

## Deploy on GitHub Pages
1. Create a new repository and upload everything in this folder (keep the `icons` folder).
2. Go to **Settings > Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
3. Open `https://<your-username>.github.io/<repo-name>/` on your phone (HTTPS is required for GPS and motion sensors).
4. iPhone: Safari > Share > Add to Home Screen. Android: Chrome menu > Add to Home screen / Install app.

## Files
- `index.html`, `style.css`, `app.js` - the app
- `manifest.webmanifest` - home screen / install settings
- `icons/` - app icons (180, 192, 512 px)

## Tuning the scoring
Thresholds are at the top of the `fix()` function and in `ev()` calls in `app.js`
(braking 2.9 m/s2, acceleration 2.5 m/s2, cornering 2.8 m/s2, jolt 7 m/s2, speeding 110 km/h).

## Branding
**Logo:** a shield (protection) holding a speed gauge (live score) above a road (the trip). The needle sits in the green zone because safe driving is the goal. The app icon has no text so it stays readable at small sizes; the wordmark appears beside it in the app.

| Colour | Hex | Use |
|---|---|---|
| Night | `#050b1a` | Background |
| Panel | `#0d1630` | Cards |
| Safe green | `#22c55e` | Safe rating, "Safe" in the wordmark, primary button |
| Caution yellow | `#facc15` | Moderate risk |
| Alert red | `#ef4444` | Unsafe, End Trip |
| Calibration blue | `#38bdf8` | Calibrating, current position |

**Wordmark:** "Drive" in white, "Safe" in green, heavy italic sans-serif (Montserrat ExtraBold Italic in the lockup image; the app uses the phone's system font).

**Files:** `favicon.svg` and `icons/` are used by the app. `brand/` holds the logo mark (with and without background), a maskable version, the wordmark lockup and a 1200x630 social image for GitHub.
