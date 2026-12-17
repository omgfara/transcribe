# Fara Transcribe (web)

Stranica koja pretvara MP3/audio/video u titlove (SRT, VTT, TXT, ASS) direktno u browseru.
Fajl se nikome ne šalje: Whisper model radi na računaru posjetioca (Transformers.js).

Fajlovi: `index.html`, `core.js`, `worker.js`, `.nojekyll`.

## Objava na GitHub Pages
1. Na github.com klikni **New repository** (npr. `fara-transcribe`), Public, **Create repository**.
2. Klikni **uploading an existing file** i prevuci SVA četiri fajla (`index.html`, `core.js`, `worker.js`, `.nojekyll`) → **Commit changes**.
   (`.nojekyll` je skriven fajl; ako ga ne možeš prevući, preskoči ga, nije obavezan.)
3. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main, folder: / (root) → Save**.
4. Za minut-dva stranica je na `https://TVOJ-USERNAME.github.io/fara-transcribe/`.

Otvaranje `index.html` dvoklikom s diska ne radi (browser blokira module i workere); mora preko linka s GitHub Pages
ili lokalno: `python -m http.server` u tom folderu pa `http://localhost:8000`.
