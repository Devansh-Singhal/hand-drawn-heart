<div align="center">

# ✍️ Hand-drawn Heart

**Some feelings are easier to graph.**
Tell your story, draw a heart with your finger, and it becomes an equation. When they tap, two parallel lines finally meet, and a chain of spinning circles redraws your heart for them, with music.

### [→ Make one now (free, no sign-up)](https://hand-drawn-heart.vercel.app)

<img src="demo.gif" width="300" alt="Two parallel lines meet, and spinning circles redraw a hand-drawn red heart from the point where they cross">

## ⭐ If you sent one, please [star this repo](https://github.com/Devansh-Singhal/hand-drawn-heart)

### It's how I know people are using it, and it helps others find it.

</div>

---

## How to send one

1. Open **[the site](https://hand-drawn-heart.vercel.app)**.
2. Type their name. If you like, add your name, how long you were "parallel" before it happened (`3 years`), and the day you met.
3. Draw a heart with your finger, in one stroke. Wobbly is perfect; it's yours. (In a hurry? There's a textbook heart too.)
4. Add a short note if you'd like, tap **Create their equation**, then **Copy link**, **WhatsApp**, or your phone's share button.

Their link opens on their name. When they tap, the music starts: two lines run side by side, one changes its slope, they cross on the day you met, and your heart is redrawn from that point. You can also save a heart-shaped QR code for a card or a gift, or switch to a plain QR.

Names, the note and your drawing live inside the link. No account or database is needed; anyone with the link can open it.

## How it works

- **Your drawing becomes an equation:** the stroke is resampled to 48 evenly spaced points and packed into 112 characters of the link. The recipient's browser runs a discrete Fourier transform on those points: every term is a circle with its own size, speed and starting angle. Spinning all 48 circles end to end traces your exact heart, wobbles included.
- **The story:** your two lines, labelled with your names, start parallel. One tilts until they cross; the crossing point is the day you met, and it's also where the heart starts. The heart's lowest point is placed exactly on that crossing.
- **The music:** an original piano piece, written for this site. Sound and drawing start together when they tap. Replay restarts both, sound can be muted, and audio pauses when the page is hidden. Reduced-motion users see the finished heart right away.
- **Link previews:** a tiny serverless function adds "A hand-drawn heart for [their name]" to each link, so WhatsApp and iMessage show their name. The note is never put in the preview.
- It's plain HTML, CSS and JavaScript, with no framework and no build step. It works on phones.

## Make your own copy

Fork this repo (top right) and import your fork on [Vercel](https://vercel.com/new), or click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Devansh-Singhal/hand-drawn-heart)

To run it locally, serve the folder with any static server that routes `/f` to `api/for.js` (or use `vercel dev`). Tests: `npm test`.

Free to use and change under the MIT license. Please keep the credit, and a ⭐ is always appreciated.

---

<div align="center">

Made by [Devansh Singhal](https://github.com/Devansh-Singhal) · [LinkedIn](https://www.linkedin.com/in/devansh-singhal000/) · If this made someone smile, **[⭐ star the repo](https://github.com/Devansh-Singhal/hand-drawn-heart)**

</div>
