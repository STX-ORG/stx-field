# STX Field

One phone app for STX supervisors and foremen. It opens to a home screen with six buttons:

| Button | What it is | Folder |
|---|---|---|
| **Tool Trailer Inventory** | Weekly tool trailer inspection → signed PDF | `trailer/` |
| **Daily Report** | Daily Project Summary → PDF to reports@stxrailroad.com | `daily/` |
| **Visa Summary** | Code Synovus Visa charges, attach receipts → one packet PDF | `visa/` (built from `source/visa/`) |
| **Material Transfer** | Inventory transfers and bills of lading → PDF to materials@stxrailroad.com | `material/` (built from the `stx-material-transfer` repo) |
| **Separation from Employment** | Termination form (employee, reason, rehire, comments, two drawn signatures, office-use section). Every field outside Office Use Only is required. Makes a PDF matching the paper STX form and emails it: share sheet on phones (PDF attached), download + pre-addressed email on computers. Defaults: To hr@stxrailroad.com, Cc pm@stxrailroad.com | `separation/` (one file, `separation/index.html`; no service worker of its own, the home screen's `sw.js` caches it) |
| **Building With Bob** | Calculators in three fold-open groups. Surfacing & ballast: station take-off, ballast, superelevation, curves, grade. Rail & materials: ties & hardware, rail weight, rail temperature, stone & fill. General construction: unit conversions, feet & inches, concrete, area & volume. Calculators sit under one Calculators dropdown. Bob's Track Procedures (from Bob Adams' procedures booklet, in `bob/booklet.js`) has a dropdown per booklet section. Railroad Specs (top dropdown) searches the railroads' sidetrack manuals (CSX, NS, BNSF, CN, CPKC, G&W, OmniTRAX, Conrail, FRA): type "csx turnout" and it lists the CSX pages about turnouts, then shows the real PDF page. Tap Bob (bottom right) for tips on the screen you're on | `bob/` (`bob/calc.js` holds every calculator and Bob's tips in `TIPS` / `BOB_QUIPS`; `bob/bob.svg` is his picture; `bob/specs.js` is the specs look-up; the manual PDFs and `specs-index.js`, their page text built with pdftotext and OCR, are in `bob/specs/`) |

Live at **https://stx-org.github.io/stx-field/**

The home screen also shows:
- **"Good morning, [first name]"** using the name already saved in Tool Trailer or Daily Report (or Visa).
- **Unfinished work** on each button: an inspection in progress, unsent daily drafts, Visa charges still to code, Material Transfer drafts not issued, a separation form not sent. Otherwise it shows the last one done.
- **Help:** Call or Text Matthew Pitsenbarger (470-755-4860).
- **Version** at the bottom, and a green **"new version is ready → Update"** bar when you push a change.

Inside each app, a **house button** in the top bar goes back to the STX Field home screen (next to the gear in Tool Trailer and Visa, top-right corner in Daily Report, at the start of the menu in Material Transfer).

## Put it on a phone
- **iPhone:** open the link in **Safari** → **Share** → **Add to Home Screen** → name it **STX Field**.
- **Android:** open the link in Chrome → **⋮** → **Add to Home screen**.

## Build a Turnout (`turnout/`)
Opens from Building With Bob. Twelve steps for a No. 8 or No. 10 turnout, in the order of Bob's procedure 6.1, with pictures, checklists, stock rail spreads, gauges and a
final inspection. A step is done only when every box is checked **and** it has a photo. A self-guarded (SMSG) frog marks step 11 and the
guard gauges N/A. The final report can't be made until everything passes or is marked N/A, then the foreman signs it.

- `turnout/data.js`: steps, pictures, pass/fail rules, saved data (`stx-turnout-v1`) and photos (IndexedDB `stx-turnout`)
- `turnout/report.js`: the PDF pages (progress, final and customer copy), same look as the Daily Project Summary, 2 MB cap
- `turnout/turnout.js`, `turnout/index.html`: the screens

**Daily Report tie-in:** any turnout worked on the date of a draft report goes in by itself (finished steps, steps in progress, that day's
photos). **Building a turnout today** on the Photos step shows it and lets the supervisor change it; once he does, `turnoutSet` stops the
automatic pick. **Add to today's daily report** in the builder opens `daily/#turnout=<id>`. On the day a turnout is finished, its whole final
report goes in instead. `daily/index.html` loads `data.js` and `report.js`.
Everything is saved on the phone; **Send to another phone** makes a file the next foreman loads.

When you change a file in `turnout/`, bump its `?v=` in `turnout/index.html`, `daily/index.html`, `daily/sw.js` and `sw.js`, then bump
`VERSION` in `sw.js`, `APP_VERSION` in `index.html` and `CACHE` in `daily/sw.js`.

## These are copies
The apps in this repo are **copies** of `stx-tool-trailer-inspection`, `stx-daily-summary`,
`stx-visa-packet` and `stx-material-transfer`, last brought up to date on Dec 5, 2026 (Daily Report
Version 25, Tool Trailer with the signature options, Visa 25, Material Transfer as of Sep 25, 2026).
Crews are moving to STX Field, so **make future changes here**; the originals stay up only so old icons
keep working long enough to back up their data.

The copies share saved data with the originals on the same phone browser (same website), except on
iPhone home-screen apps, where each icon keeps its own data. If you ever change how an app saves its
data, give the STX Field copy new storage names first.

## Making changes
| To change… | Edit | Then |
|---|---|---|
| Building With Bob | `bob/calc.js` (each calculator is one entry in `CALCS`) | bump `CALC_VERSION` in `bob/calc.js` and `VERSION` in `sw.js` (the home screen service worker caches `bob/`) |
| Separation from Employment | `separation/index.html` | bump `APP_VERSION` in `index.html` and `VERSION` in `sw.js` |
| Home screen (buttons, help contact, wording) | `index.html` | bump `APP_VERSION` in `index.html` **and** `VERSION` in `sw.js` |
| Tool Trailer | files in `trailer/` (see the table in the original repo's README) | bump `VERSION` in `trailer/sw.js` |
| Daily Report | `daily/app.js`, `daily/index.html` | bump `CACHE` in `daily/sw.js` |
| Visa | source in `source/visa/src/` | build it (below) |
| Material Transfer | source in the `stx-material-transfer` repo | build there with `npx vite build --config vite.spa.config.ts --base /stx-field/material/ --outDir <folder>`, copy the result into `material/`, then redo the STX Field lines in `material/index.html` (title STX Field, `apple-touch-icon` and `manifest` pointing at `/stx-field/`, load `./home-button.js`) and keep `material/home-button.js` |
| Icon | `assets/icon-1024.png` is the master; the other sizes are made from it | bump versions as above |

Keep `home-button.js` (in `trailer/js/`, `daily/`, `material/`, `separation/`, `source/visa/public/`) and the line that loads it in each
app's `index.html`. If the house button disappears after a change, that line is what went missing.

### Building Visa
```bash
cd source/visa
npm ci
npm run build:pages     # writes the finished app into ../../visa/
```
Commit both `source/visa/` and `visa/`. The Visa version number is `APP_VERSION` in
`source/visa/src/routes/index.tsx`. The Visa training example (July 31) is under Visa → Settings → Training.

## Adding another app later
1. Copy its files into a new folder (e.g. `transfer/`).
2. In that app's `index.html`: load `./home-button.js`, and point `rel="manifest"` and `apple-touch-icon` at `../`.
3. Give its service worker cache names that start with `stx-field-<app>-` and only delete its own.
4. Add an `<a class="tile">` to the home screen `index.html` and bump the versions.

## Back up & move
`backup.html` and `stx-move.js` (loaded by the home screen) let a phone save everything STX Field and the
old separate apps stored into one file, and load it back. In STX Field a blue bar offers **Restore your
data** until it's used or closed. Restoring a Daily, Visa, Tool Trailer or Material Transfer backup only
replaces that app's data, so several backups can be restored one after another.

## Hosting
GitHub Pages → Settings → Pages → Deploy from a branch → **main / (root)**.
