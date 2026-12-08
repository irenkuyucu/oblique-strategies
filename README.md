# Oblique Strategies: Over One Hundred Worthwhile Dilemmas

A web-based Oblique Strategies deck with a tactile, 3D experience.

Try it at [**oblique.iren.is**](https://oblique.iren.is/)

## What this is
Oblique Strategies is a set of creative prompts conceived by Brian Eno and Peter Schmidt, first published in 1975. Each card offers a brief, often cryptic instruction meant to jolt you out of habitual thinking. The deck has been a quiet companion to musicians, writers, designers, and others for decades, helping them find unexpected paths forward in creative pursuits.

This app is an unofficial, non-commercial digital adaptation of the First Edition and is not affiliated with or endorsed by the original creators or rights holders.

- Read more about Oblique Strategies: https://en.wikipedia.org/wiki/Oblique_Strategies
- Buy the official deck: https://enoshop.co.uk/products/oblique-strategies

## How to use the app
- Tap or click the deck (or press Space) to draw a prompt.
- Drag the revealed card to play around with it.
- Open History to revisit cards you have drawn.
- Use Shuffle to reset the deck.

The intro card carries your own edition number. Everyone who opens the app gets the next one.

## Under the hood
The deck lives in a small 3D scene that runs right in your browser: a card box you tap to draw from, and cards you can drag and tilt in your hand. The scene is built with three.js, a library for 3D graphics on the web, brought into React through React Three Fiber and Drei. Each card's text is lettered onto it as it's drawn, rather than stored as a picture. The site is built with Vite.

Behind the scenes, a small Python server shuffles a fresh deck for each visitor and deals it one card at a time, so nothing repeats until you've seen all 114. It also keeps count of the edition numbers. It uses only Python's built-in tools, and it stores what it needs in SQLite, a database that lives in a single file.

## Credits and copyright
All credit for the original Oblique Strategies and subsequent editions goes to Brian Eno and Peter Schmidt.

I built this app as a small passion project. I came across the strategies a while back, and wanted a simple, beautiful way to carry them with me.

Questions, thoughts, or just want to say hi? You can reach me at icankuyucu@gmail.com.

Made with love in Istanbul, January 2026.
