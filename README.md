# Yassin Khalid Portfolio

Experimental portfolio landing page with dot-matrix hands hero.

Live: https://yassin-khalid-portfolio.vercel.app

## Tech stack

- **Plain HTML, CSS, and vanilla JavaScript** — no framework, no build step.
- **Canvas 2D** renders the dot-matrix hands every frame (drift, breathe, roll, glitch pose dissolve).
- **WebAudio** synthesizes the Badinerie (Nokia-style) ringtone in the browser; no audio file.
- **Inter** from Google Fonts.
- Images (project thumbnails, signature, CV PDF) are currently **inlined as base64 data URIs** inside `index.html`, which is why the file is ~16 MB. A future cleanup should split assets into an `assets/` folder and compress images.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy

Static site — deploy the folder as-is on Vercel, GitHub Pages, or Netlify. No build command, no environment variables.

## Structure

```text
.
├── index.html   # entire site: markup + styles + scripts + inlined assets
└── README.md
```

## Notes

- Mobile: hamburger menu, medium-weight hand dots, right fingertip ~5px above left.
- Sound starts on entry where the browser allows it, otherwise on first interaction; mute toggle bottom-right.
- Planned: page-by-page redesign, copywriting, Arabic RTL version, use cases from Figma materials, split assets, GitHub + Vercel auto-deploy.
