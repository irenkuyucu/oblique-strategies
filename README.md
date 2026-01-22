# Oblique Strategies: Over One Hundred Worthwhile Dilemmas

A web-based Oblique Strategies deck with a tactile, 3D experience.

## What this is
Oblique Strategies is a set of creative prompts conceived by Brian Eno and Peter Schmidt, first published in 1975. Each card offers a brief, often cryptic instruction meant to jolt you out of habitual thinking. The deck has been a quiet companion to musicians, writers, designers, and others for decades, helping them find unexpected paths forward in creative pursuits.

This app is an unofficial, non-commercial digital adaptation of the First Edition and is not affiliated with or endorsed by the original creators or rights holders.

- Read more about Oblique Strategies: https://en.wikipedia.org/wiki/Oblique_Strategies

- Buy the official deck: https://enoshop.co.uk/products/oblique-strategies

## How to use
- Tap or click the deck (or press Space) to draw a prompt.
- Drag the revealed card to play with it.
- Use Shuffle to reset the deck.
- Open History to revisit cards you have drawn (stored locally in your browser).

## Tech stack
- React + Vite
- three.js + @react-three/fiber + @react-three/drei for the 3D scene
- Netlify Functions for the deck and edition number APIs
- Upstash Redis for persistent deck state and edition numbering in production

## Local development
```bash
npm install
npm run dev
```

The Vite dev server includes a local in-memory `/api/deck` and `/api/deck/draw` implementation (see `vite.config.js`), so you can run the app without Redis locally.

## Deployment
Netlify is configured via `netlify.toml` and exposes:
- `/api/deck` -> `netlify/functions/deck.js`
- `/api/deck/draw` -> `netlify/functions/deck-draw.js`
- `/api/edition-number` -> `netlify/functions/edition-number.js`

Environment variables required for production:
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

## Project structure
- `src/App.jsx` - overlays, history, about modal, and localStorage persistence
- `src/scene/Scene.jsx` - 3D scene and deck API calls
- `src/scene/Card.jsx` - 3D card mesh, texture, and interaction
- `src/utils/cardCanvas.js` - canvas renderer for card text
- `src/utils/useEditionNumber.js` - client-side edition number retrieval and caching
- `netlify/cards-data.js` - card list and metadata
- `netlify/cards-logic.js` - shuffle and card lookup utilities
- `netlify/functions/` - serverless deck endpoints backed by Upstash Redis for deck state and edition numbering

## Credits and copyright
All credit for the original Oblique Strategies and subsequent editions goes to Brian Eno and Peter Schmidt.

This app was built by Iren Can Kuyucu as a small passion project. I came across the strategies a while back, and wanted a simple, beautiful way to carry them with me.

Questions, thoughts, or just want to say hi? You can reach me at icankuyucu@gmail.com.

Made with love in Istanbul, January 2026.
