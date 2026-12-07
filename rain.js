// Falling green "digital rain" drawn on a full-page canvas behind the content.
// Brightness and the fade toward the text column are set in styles.css (.rain).
// A button in the corner turns the rain off; the choice is remembered for next visit.
(() => {
  const GLYPHS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789";
  const SIZE = 16;           // px per character cell
  const FPS = 18;            // the film's rain is slow; this also keeps CPU low
  const TRAIL = "rgba(2, 10, 4, 0.12)"; // page background, translucent: older characters fade out
  const BODY = "#00ff41";
  const HEAD = "#c8ffd4";
  const STORE_KEY = "rain";  // localStorage: "off" when the visitor turned the rain off

  const canvas = document.createElement("canvas");
  canvas.className = "rain";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");

  let w = 0, h = 0, drops = [];
  const glyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${SIZE}px "JetBrains Mono", "MS Gothic", monospace`;
    ctx.textBaseline = "top";
    // Keep existing columns where they were; new columns start at a random height above the screen.
    const cols = Math.ceil(w / SIZE);
    drops = Array.from({ length: cols }, (_, i) => drops[i] ?? -Math.random() * (h / SIZE));
  };

  const step = () => {
    ctx.fillStyle = TRAIL;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < drops.length; i++) {
      const x = i * SIZE, y = drops[i] * SIZE;
      // Repaint the previous head in green, then draw the new bright head below it.
      ctx.fillStyle = BODY;
      ctx.fillText(glyph(), x, y - SIZE);
      ctx.fillStyle = HEAD;
      ctx.fillText(glyph(), x, y);
      drops[i] = y > h && Math.random() > 0.975 ? 0 : drops[i] + 1;
    }
  };

  resize();

  // Animation loop, started and stopped by the button. Browsers also pause it in background tabs.
  let raf = 0, last = 0;
  const loop = (t) => {
    raf = requestAnimationFrame(loop);
    if (t - last >= 1000 / FPS) {
      last = t;
      step();
    }
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    // Reduced motion: one still frame of rain, no animation.
    drops = drops.map(() => Math.random() * (h / SIZE));
    for (let i = 0; i < 40; i++) step();
  } else {
    // Only redraw from scratch when the width changes or the window grows taller,
    // so a phone's address bar sliding in and out doesn't wipe the rain.
    let lastW = w, lastH = h;
    window.addEventListener("resize", () => {
      if (window.innerWidth !== lastW || window.innerHeight > lastH) {
        resize();
        lastW = w;
        lastH = h;
      }
    });
  }

  // The on/off button. Its label says what a click does.
  const button = document.createElement("button");
  button.type = "button";
  button.className = "rain-toggle";
  // Lives in the footer: fixed in the corner on wide screens, a plain button there on narrow ones.
  (document.querySelector(".foot .wrap") || document.body).appendChild(button);

  const remembered = (value) => {
    try {
      if (value === undefined) return localStorage.getItem(STORE_KEY);
      value === null ? localStorage.removeItem(STORE_KEY) : localStorage.setItem(STORE_KEY, value);
    } catch { /* storage blocked: the choice just won't be remembered */ }
  };

  const setRain = (on) => {
    canvas.hidden = !on;
    button.textContent = on ? "Turn rain off" : "Turn rain on";
    if (on && !reduced) start(); else stop();
  };

  button.addEventListener("click", () => {
    const on = canvas.hidden; // currently off, so this click turns it on
    remembered(on ? null : "off");
    setRain(on);
  });

  setRain(remembered() !== "off");
})();
