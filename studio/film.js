// An open strip of 35 mm film. The emulsion, frame dividers and perforations
// share the same helical surface and are projected in depth order.
(() => {
  const canvas = document.getElementById("film");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const poster = document.getElementById("poster");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const bands = [-1, -.95, -.90, -.77, -.72, -.66, -.45, -.22, 0, .22, .45, .66, .72, .77, .90, .95, 1];
  const segments = 288;
  const turns = 1.64;
  let width = 0, height = 0, angle = 0, target = 0, frame = 0;

  function point(t, u, scale) {
    const theta = t * turns * Math.PI * 2 - .60 + angle;
    const x = (t - .5) * 3.85 + u * .62;
    const y = Math.cos(theta) * .80;
    const z = Math.sin(theta) * .83;
    return [
      width * .53 + scale * (.89 * x + .23 * y + .22 * z),
      height * .49 + scale * (-.27 * x - .84 * y + .27 * z),
      z - x * .18 - y * .14
    ];
  }
  function ink(i, u) {
    const t = (i + .5) / segments;
    const a = t * turns * Math.PI * 2 - .60 + angle;
    const specular = Math.pow(Math.max(0, Math.cos(a - .48)), 7);
    const rim = Math.pow(Math.max(0, Math.cos(a + 2.15)), 8);
    const frameIndex = Math.floor(i / 16);
    const edge = Math.abs(u);
    const spec = specular * (1 - .15 * u);
    let light = 14 + 49 * spec + 23 * rim;
    if (edge > .94) light += 18;
    if (edge < .68 && i % 16 > 0) {
      const across = (i % 16) / 16 + u * .40;
      const streak = Math.max(0, Math.cos(across * 4.7 + frameIndex * .7));
      light += 13 + 20 * streak + 8 * (u + 1);
    }
    if (edge > .89 && edge < .94 && i % 8 === 1) light += 18;
    const hue = 249 + 14 * Math.cos(a + .6);
    return 'hsl(' + hue + ' ' + (26 + 19 * specular) + '% ' + Math.min(94, light) + '%)';
  }
  function paint() {
    if (!width || !height) return;
    const wash = ctx.createLinearGradient(0, 0, width, height);
    wash.addColorStop(0, "#e0d9ff"); wash.addColorStop(.49, "#b8a5f0"); wash.addColorStop(1, "#998cdb");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width * .54, height * .82);
    ctx.scale(width * .44, height * .12);
    const shadow = ctx.createRadialGradient(0, 0, .03, 0, 0, 1);
    shadow.addColorStop(0, "rgba(44,27,92,.36)"); shadow.addColorStop(1, "rgba(44,27,92,0)");
    ctx.fillStyle = shadow; ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    const scale = Math.min(width / 4.44, height / 2.45);
    const strips = Array.from({length: segments + 1}, (_, i) => bands.map(u => point(i / segments, u, scale)));
    const order = Array.from({length: segments}, (_, i) => i).sort((a,b) => strips[a][8][2] - strips[b][8][2]);
    for (const i of order) {
      const left = strips[i], right = strips[i + 1];
      for (let j = 0; j < bands.length - 1; j++) {
        const u = (bands[j] + bands[j + 1]) / 2;
        if (Math.abs(u) > .77 && Math.abs(u) < .90 && i % 4 < 2) continue;
        const quad = [left[j], right[j], right[j + 1], left[j + 1]];
        const cx = (quad[0][0] + quad[2][0]) / 2, cy = (quad[0][1] + quad[2][1]) / 2;
        ctx.fillStyle = ink(i, u);
        ctx.beginPath();
        quad.forEach(([x,y], n) => {
          // A subpixel overlap keeps adjacent faces continuous on high-DPI displays.
          const px = x + .36 * Math.sign(x - cx), py = y + .36 * Math.sign(y - cy);
          if (n === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath(); ctx.fill();
      }
    }
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width; height = rect.height;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }
  function tick() {
    frame = 0;
    angle += (target - angle) * .28;
    paint();
    if (Math.abs(target - angle) > .004) frame = requestAnimationFrame(tick);
  }
  function tilt(value) {
    if (motion.matches || canvas.hidden) return;
    target = value;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  poster.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    const rect = poster.getBoundingClientRect();
    tilt(((event.clientX - rect.left) / rect.width - .5) * .42);
  });
  poster.addEventListener("pointerleave", () => tilt(0));
  motion.addEventListener("change", () => {
    cancelAnimationFrame(frame); frame = 0; angle = target = 0; paint();
  });
  new ResizeObserver(resize).observe(canvas);
})();
