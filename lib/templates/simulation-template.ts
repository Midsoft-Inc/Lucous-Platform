/**
 * Starter template for Lucous HTML simulations (downloadable from the course builder).
 * NOTE: the HTML below must not contain backticks or template placeholders.
 */
export const SIMULATION_TEMPLATE_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Projectile Motion Lab</title>
<!--
  ================================================================
  LUCOUS SIMULATION TEMPLATE
  ================================================================
  A simulation is an interactive model learners explore. Lucous
  listens for two messages (both optional):

    // Mark the lesson complete (e.g. after meaningful exploration):
    window.parent.postMessage({ type: "LUCOUS_COMPLETE" }, "*");

    // Report a challenge score (saved like a game, awards XP):
    window.parent.postMessage({ type: "LUCOUS_SCORE", score: 3, maxScore: 3 }, "*");

  Learners can also press "Mark complete" in the player.

  Upload this file (or a .zip with index.html + assets) in the course
  builder: Add lesson -> Simulation -> Import HTML.
  Sandbox rules: no cookies/localStorage; relative asset paths; https CDNs OK.
  ================================================================
-->
<style>
  :root { --violet:#7C3AED; --violet-dark:#5B21B6; --soft:#F3EEFF; --ink:#171329; --muted:#686380; --line:#E9E5F6; }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; }
  body { font-family: Poppins, "Segoe UI", system-ui, sans-serif; background: #F8F7FD; color: var(--ink); display: flex; flex-direction: column; }
  header { padding: 14px 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  header h1 { margin: 0; font-size: 20px; }
  .pill { background: var(--soft); color: var(--violet-dark); border-radius: 999px; padding: 6px 12px; font-size: 13px; font-weight: 600; }
  .wrap { flex: 1; display: grid; grid-template-columns: 1fr 280px; gap: 14px; padding: 0 18px 18px; min-height: 0; }
  @media (max-width: 720px) { .wrap { grid-template-columns: 1fr; } }
  canvas { width: 100%; height: 100%; min-height: 260px; background: linear-gradient(#FFFFFF, #F3EEFF); border: 1px solid var(--line); border-radius: 18px; }
  .panel { background: #fff; border: 1px solid var(--line); border-radius: 18px; padding: 16px; display: flex; flex-direction: column; gap: 14px; }
  label { font-size: 13px; color: var(--muted); display: flex; justify-content: space-between; }
  label b { color: var(--ink); }
  input[type=range] { width: 100%; accent-color: var(--violet); }
  button { font: inherit; cursor: pointer; border: 0; border-radius: 999px; padding: 12px; font-weight: 600; background: var(--violet); color: #fff; }
  button:hover { background: var(--violet-dark); }
  button.ghost { background: var(--soft); color: var(--violet-dark); }
  .stat { font-size: 13px; color: var(--muted); line-height: 1.7; }
  .stat b { color: var(--ink); }
  .hint { font-size: 12px; color: var(--muted); }
</style>
</head>
<body>
<header>
  <h1>Projectile Motion Lab</h1>
  <span class="pill" id="challenge">Challenge: hit the flag (0/3)</span>
</header>
<div class="wrap">
  <canvas id="c" aria-label="Projectile simulation"></canvas>
  <div class="panel">
    <label>Launch angle <b><span id="aVal">45</span>°</b></label>
    <input id="angle" type="range" min="5" max="85" value="45" />
    <label>Launch speed <b><span id="vVal">20</span> m/s</b></label>
    <input id="speed" type="range" min="5" max="35" value="20" />
    <label>Gravity <b><span id="gVal">9.8</span> m/s²</b></label>
    <input id="gravity" type="range" min="16" max="250" value="98" />
    <button id="launch">Launch</button>
    <button id="reset" class="ghost">New target</button>
    <div class="stat">Range: <b id="range">–</b> m<br />Max height: <b id="height">–</b> m<br />Flight time: <b id="time">–</b> s</div>
    <div class="hint">Try different angles. Which angle gives the longest range?</div>
  </div>
</div>
<script>
(function () {
  var canvas = document.getElementById("c"), ctx = canvas.getContext("2d");
  var angle = document.getElementById("angle"), speed = document.getElementById("speed"), gravity = document.getElementById("gravity");
  var SCALE = 8, launches = 0, hits = 0, completed = false, anim = null;
  var target = 40;

  function resize() { canvas.width = canvas.clientWidth * devicePixelRatio; canvas.height = canvas.clientHeight * devicePixelRatio; draw([]); }
  function g() { return gravity.value / 10; }
  function labels() {
    document.getElementById("aVal").textContent = angle.value;
    document.getElementById("vVal").textContent = speed.value;
    document.getElementById("gVal").textContent = g().toFixed(1);
  }
  function newTarget() { target = 15 + Math.round(Math.random() * 60); draw([]); }

  function draw(path) {
    var w = canvas.width, h = canvas.height, dpr = devicePixelRatio, ground = h - 30 * dpr;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#E9E5F6"; ctx.fillRect(0, ground, w, h - ground);
    // flag
    var fx = 30 * dpr + target * SCALE * dpr;
    ctx.fillStyle = "#5B21B6"; ctx.fillRect(fx, ground - 40 * dpr, 3 * dpr, 40 * dpr);
    ctx.fillStyle = "#A855F7"; ctx.beginPath(); ctx.moveTo(fx + 3 * dpr, ground - 40 * dpr); ctx.lineTo(fx + 25 * dpr, ground - 32 * dpr); ctx.lineTo(fx + 3 * dpr, ground - 24 * dpr); ctx.fill();
    // path
    ctx.strokeStyle = "#7C3AED"; ctx.lineWidth = 2.5 * dpr; ctx.beginPath();
    path.forEach(function (p, i) { var x = 30 * dpr + p[0] * SCALE * dpr, y = ground - p[1] * SCALE * dpr; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke();
    if (path.length) { var last = path[path.length - 1]; ctx.fillStyle = "#7C3AED"; ctx.beginPath(); ctx.arc(30 * dpr + last[0] * SCALE * dpr, ground - last[1] * SCALE * dpr, 6 * dpr, 0, 7); ctx.fill(); }
  }

  function launch() {
    cancelAnimationFrame(anim);
    var a = angle.value * Math.PI / 180, v = Number(speed.value), G = g();
    var vx = v * Math.cos(a), vy = v * Math.sin(a), T = 2 * vy / G;
    var range = vx * T, peak = vy * vy / (2 * G);
    document.getElementById("range").textContent = range.toFixed(1);
    document.getElementById("height").textContent = peak.toFixed(1);
    document.getElementById("time").textContent = T.toFixed(2);
    var path = [], t0 = performance.now();
    function step(now) {
      var t = Math.min(T, (now - t0) / 1000 * 1.5);
      path.push([vx * t, Math.max(0, vy * t - 0.5 * G * t * t)]);
      draw(path);
      if (t < T) anim = requestAnimationFrame(step); else landed(range);
    }
    anim = requestAnimationFrame(step);
  }

  function landed(range) {
    launches++;
    if (Math.abs(range - target) <= 2) {
      hits++;
      document.getElementById("challenge").textContent = "Challenge: hit the flag (" + Math.min(hits, 3) + "/3)";
      if (hits <= 3) window.parent.postMessage({ type: "LUCOUS_SCORE", score: Math.min(hits, 3), maxScore: 3 }, "*");
      newTarget();
    }
    // Count the lab as explored after 3 launches.
    if (!completed && launches >= 3) {
      completed = true;
      window.parent.postMessage({ type: "LUCOUS_COMPLETE" }, "*");
    }
  }

  [angle, speed, gravity].forEach(function (el) { el.addEventListener("input", labels); });
  document.getElementById("launch").onclick = launch;
  document.getElementById("reset").onclick = newTarget;
  window.addEventListener("resize", resize);
  labels(); resize();
})();
</script>
</body>
</html>
`;
