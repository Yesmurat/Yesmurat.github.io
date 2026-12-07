# yesmurat.github.io

Personal portfolio. Plain HTML/CSS/JS, no build step.

- `index.html`: all page content (experience, projects, education).
- `styles.css`: colors, type and layout; Matrix theme, always dark.
- `waveform.js`: the timeline at the top. Edit the `rows` array to add a role or project (dates as `YYYY-MM-DD` or `"now"`; `href` should match an `id` in `index.html`). A new row makes the drawing taller on its own.
- `rain.js`: the falling green "digital rain" behind the page. Speed and colors are at the top of the file; brightness and the fade behind the text are in `.rain` in `styles.css`. The corner button turns it off and remembers the choice.
- `og.png`: the 1200×630 preview image shown when the link is shared (LinkedIn, iMessage, Slack). Replace it to change the preview.
- `Yesmurat_Sagyndyk_Resume.pdf`: linked from the header. Replace the file to update it.

Preview locally: `python3 -m http.server 8765`, then open http://localhost:8765.
