// Draws the hero timeline as a logic-analyzer waveform.
// To add or change an entry, edit `rows` below; dates are YYYY-MM-DD or "now".
(() => {
  const svg = document.getElementById("wave");
  if (!svg) return;

  const rows = [
    { name: "education", segs: [
      { from: "2025-06-01", to: "2027-06-15", label: "B.S. EE, Drexel", href: "#education", title: "B.S. Electrical Engineering, Drexel University, expected June 2027" },
    ] },
    { name: "experience", segs: [
      { from: "2026-04-01", to: "2026-06-14", label: "Texer.AI", href: "#texer", title: "RTL Design Engineer Intern, Texer.AI, Apr to Jun 2026" },
      { from: "2026-06-15", to: "2026-08-31", label: "Ghalam", href: "#ghalam", title: "FPGA Engineer Intern, Ghalam, Jun to Aug 2026" },
      { from: "2026-11-01", to: "now", label: "VLSI lab", href: "#vlsi", title: "Undergraduate Researcher, VLSI and Architecture Lab, Nov 2026 to present" },
    ] },
    { name: "projects", segs: [
      { from: "2025-06-01", to: "2025-12-31", label: "Daedalus", href: "#daedalus", title: "Daedalus, RV32IM RISC-V core, Jun to Dec 2025" },
      { from: "2026-08-01", to: "now", label: "ITCH book", href: "#itch", title: "ITCH order book, Aug 2026 to present" },
    ] },
    { name: "capstone", segs: [
      { from: "2026-09-01", to: "now", label: "Wildlife", href: "#wildlife", title: "Wildlife Collision Mitigation System, senior design team project, Sep 2026 to present" },
    ] },
  ];

  const NS = "http://www.w3.org/2000/svg";
  const W = 1000; // the SVG viewBox width in index.html
  const X0 = 130, X1 = 985; // horizontal extent of the traces
  const NAME_X = X0 - 16;
  const CLK_Y = 50, CLK_H = 8; // clock midline and half-swing
  const ROW0 = 95, ROW_H = 45, HALF = 12; // first bus midline, row pitch, bus half-height
  const BOTTOM = ROW0 + (rows.length - 1) * ROW_H + 27; // where the cursor line and ticks end
  const H = BOTTOM + 18; // total height; the viewBox in index.html is the same for the 4 rows shown
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const LABEL_PX = 14; // must match .w-label font-size in styles.css
  const CHAR_W = LABEL_PX * 0.6; // JetBrains Mono characters are 0.6em wide
  const BASELINE = 5; // puts a label's text visually centred on its row

  const START = new Date(2025, 5, 1);
  const END = new Date(2027, 6, 1);
  const MONTHS = (END.getFullYear() - START.getFullYear()) * 12 + END.getMonth() - START.getMonth();
  const NOW = new Date(Math.min(Date.now(), END.getTime() - 1));

  const monthStart = (i) => new Date(START.getFullYear(), START.getMonth() + i, 1);
  const parse = (s) => (s === "now" ? NOW : new Date(s + "T00:00:00"));
  const toX = (d) => X0 + ((X1 - X0) * (d - START)) / (END - START);
  const rowY = (i) => ROW0 + i * ROW_H;
  const labelWidth = (label) => label.length * CHAR_W;
  const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  const nowX = toX(NOW);

  const el = (tag, attrs = {}, parent = svg) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    parent.appendChild(n);
    return n;
  };
  const text = (str, attrs, parent) => { const t = el("text", attrs, parent); t.textContent = str; return t; };

  // Ruler: one tick per month, labels at the start and each January/June.
  for (let i = 0; i <= MONTHS; i++) {
    const d = monthStart(i);
    const tx = toX(d);
    const labelled = i < MONTHS && (d.getMonth() === 0 || d.getMonth() === 5);
    el("line", { x1: tx, x2: tx, y1: labelled ? 16 : 20, y2: 26, class: "w-tick" + (labelled ? " major" : "") });
    if (labelled) text(fmt(d), { x: tx, y: 11, class: "w-axis", "text-anchor": i === 0 ? "start" : "middle" });
  }

  // Signal names.
  text("clk", { x: NAME_X, y: CLK_Y + BASELINE, class: "w-name", "text-anchor": "end" });
  rows.forEach((r, i) => text(r.name, { x: NAME_X, y: rowY(i) + BASELINE, class: "w-name", "text-anchor": "end" }));

  // Everything right of X0 is revealed by a sweeping clip, like a simulation running.
  const defs = el("defs");
  const clip = el("clipPath", { id: "wave-clip" }, defs);
  const clipRect = el("rect", { x: 0, y: 0, width: X0, height: H }, clip);
  const traces = el("g", { "clip-path": "url(#wave-clip)" });
  // Box labels get their own layer, moved above the "now" cursor further down.
  const labels = el("g", { "clip-path": "url(#wave-clip)" });

  // Clock: one period per month.
  let clkPath = "";
  for (let i = 0; i < MONTHS; i++) {
    const a = toX(monthStart(i)), b = toX(monthStart(i + 1)), m = (a + b) / 2;
    clkPath += `${i ? "L" : "M"}${a} ${CLK_Y + CLK_H}V${CLK_Y - CLK_H}H${m}V${CLK_Y + CLK_H}H${b}`;
  }
  el("path", { d: clkPath, class: "w-clk" }, traces);

  // Buses: a dotted midline means nothing on that signal (high impedance).
  const inside = [], outside = [];
  rows.forEach((r, i) => {
    const cy = rowY(i);
    el("line", { x1: X0, x2: X1, y1: cy, y2: cy, class: "w-hiz" }, traces);
    for (const s of r.segs) {
      const a = toX(parse(s.from));
      let b = toX(parse(s.to));
      // An ongoing entry that is still too short for its label stretches past "now"
      // until the label fits; the part after "now" is dimmed like the rest of the future.
      if (s.to === "now") b = Math.min(X1, Math.max(b, a + labelWidth(s.label) + 14));
      const w = b - a, slant = Math.min(5, w / 2);
      const link = el("a", { href: s.href, class: "w-seg" }, traces);
      el("title", {}, link).textContent = s.title;
      el("path", {
        d: `M${a} ${cy}L${a + slant} ${cy - HALF}H${b - slant}L${b} ${cy}L${b - slant} ${cy + HALF}H${a + slant}Z`,
        class: "w-bus",
      }, link);
      if (labelWidth(s.label) + 14 <= w) inside.push({ label: s.label, x: (a + b) / 2, y: cy + BASELINE });
      else outside.push({ label: s.label, href: s.href, x: b + 7, y: cy + BASELINE });
    }
  });

  // Dim the part of the timeline that hasn't happened yet.
  el("rect", { x: nowX, y: 30, width: X1 - nowX + 4, height: BOTTOM - 37, class: "w-future" }, traces);
  // Box labels sit above the dimming and the cursor so they stay bright and unbroken.
  // A label the cursor crosses gets a dark backing. Clicks fall through to the box (see styles.css).
  for (const o of inside) {
    const half = labelWidth(o.label) / 2;
    if (o.x - half - 3 < nowX && nowX < o.x + half + 3)
      el("rect", { x: o.x - half - 3, y: o.y - 13, width: half * 2 + 6, height: 18, class: "w-label-bg" }, labels);
    text(o.label, { x: o.x, y: o.y, class: "w-label", "text-anchor": "middle" }, labels);
  }
  // Labels that don't fit inside a short past segment sit just after it.
  for (const o of outside) {
    // Same target as the segment, so keep it out of the tab order and the accessibility tree.
    const link = el("a", { href: o.href, class: "w-seg", tabindex: "-1", "aria-hidden": "true" }, traces);
    el("rect", { x: o.x - 3, y: o.y - 13, width: labelWidth(o.label) + 6, height: 18, class: "w-label-bg" }, link);
    text(o.label, { x: o.x, y: o.y, class: "w-label" }, link);
  }

  // Graduation marker and the "now" cursor.
  const gradX = toX(new Date(2027, 5, 15));
  el("line", { x1: gradX, x2: gradX, y1: BOTTOM - 6, y2: BOTTOM, class: "w-tick major" }, traces);
  text("graduation", { x: gradX, y: BOTTOM + 12, class: "w-grad", "text-anchor": "end" }, traces);
  const cursor = el("line", { x1: X0, x2: X0, y1: 16, y2: BOTTOM, class: "w-cursor" });
  const cursorLabel = text(fmt(NOW), { x: nowX, y: BOTTOM + 12, class: "w-cursor-label", "text-anchor": "middle", opacity: 0 });
  svg.appendChild(labels);

  // Reveal everything left of `sweep`; the cursor follows the sweep but stops at "now".
  const draw = (sweep) => {
    clipRect.setAttribute("width", sweep);
    const cx = Math.min(sweep, nowX);
    cursor.setAttribute("x1", cx);
    cursor.setAttribute("x2", cx);
  };

  // On narrow screens the waveform scrolls sideways: start scrolled to the end, where "now" is.
  const scroller = svg.parentElement;
  scroller.scrollLeft = scroller.scrollWidth;

  const finish = () => { draw(W); cursorLabel.setAttribute("opacity", 1); };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finish();
    return;
  }

  const DUR = 1400, t0 = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const step = (t) => {
    const progress = Math.min(1, Math.max(0, (t - t0) / DUR));
    draw(X0 + (W - X0) * ease(progress));
    if (progress < 1) requestAnimationFrame(step);
    else finish();
  };
  requestAnimationFrame(step);
})();
