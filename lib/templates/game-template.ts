/**
 * Starter template for Lucous HTML games (downloadable from the course builder).
 * Kept as a string module so it is bundled reliably in serverless deployments.
 * NOTE: the HTML below must not contain backticks or template placeholders.
 */
export const GAME_TEMPLATE_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>My Lucous Game</title>
<!--
  ================================================================
  LUCOUS GAME TEMPLATE
  ================================================================
  How it works
  1. Edit GAME_TITLE, QUESTIONS and SECONDS below (or replace the
     whole game with your own — anything that runs in a browser).
  2. When a round ends, report the score to Lucous:
       window.parent.postMessage({ type: "LUCOUS_SCORE", score: 7, maxScore: 10 }, "*");
     - score and maxScore are numbers, 0 <= score <= maxScore.
     - Lucous saves the attempt, awards XP for beating the learner's
       best, and completes the lesson at 60% or more.
  3. Upload this file (or a .zip with index.html + assets) in the
     course builder: Add lesson -> Game -> Import HTML.

  Rules (the game runs in a secure sandbox)
  - No cookies, localStorage or sessionStorage (they are blocked).
  - Use relative paths for assets inside a zip (./img/cat.png).
  - Scripts/fonts from https CDNs are allowed.
  ================================================================
-->
<style>
  :root { --violet:#7C3AED; --violet-dark:#5B21B6; --soft:#F3EEFF; --ink:#171329; --muted:#686380; --line:#E9E5F6; --ok:#16A34A; --bad:#DC2626; }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; }
  body { font-family: Poppins, "Segoe UI", system-ui, sans-serif; background: linear-gradient(160deg, #F8F7FD, #EDE9FE); color: var(--ink); display: flex; align-items: center; justify-content: center; }
  .card { width: min(600px, 94vw); background: #fff; border: 1px solid var(--line); border-radius: 24px; padding: 28px; box-shadow: 0 24px 60px -24px rgba(91,33,182,.35); text-align: center; }
  h1 { margin: 0 0 6px; font-size: clamp(24px, 4vw, 32px); }
  p { margin: 0 0 18px; color: var(--muted); }
  .hud { display: flex; justify-content: space-between; font-size: 14px; color: var(--muted); margin-bottom: 12px; }
  .bar { height: 8px; background: var(--soft); border-radius: 99px; overflow: hidden; margin-bottom: 20px; }
  .bar i { display: block; height: 100%; background: linear-gradient(90deg, var(--violet-dark), #A855F7); transition: width .25s linear; }
  .q { font-size: clamp(22px, 4.5vw, 32px); font-weight: 700; margin: 8px 0 22px; }
  .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  button { font: inherit; cursor: pointer; border-radius: 14px; border: 1.5px solid var(--line); background: #fff; padding: 14px; font-size: 18px; font-weight: 600; color: var(--ink); transition: transform .1s, border-color .15s, background .15s; }
  button:hover { border-color: #C4B5FD; transform: translateY(-1px); }
  button.right { background: #DCFCE7; border-color: var(--ok); }
  button.wrong { background: #FEE2E2; border-color: var(--bad); }
  .primary { background: var(--violet); color: #fff; border-color: var(--violet); border-radius: 999px; padding: 14px 30px; font-size: 16px; }
  .primary:hover { background: var(--violet-dark); }
  .big { font-size: 64px; font-weight: 800; color: var(--violet); margin: 8px 0; }
  .hidden { display: none; }
</style>
</head>
<body>
<main class="card" aria-live="polite">
  <section id="start">
    <h1 id="title"></h1>
    <p>Answer as many questions as you can before time runs out.</p>
    <button class="primary" id="go">Start</button>
  </section>
  <section id="play" class="hidden">
    <div class="hud"><span id="qnum"></span><span id="score"></span><span id="time"></span></div>
    <div class="bar"><i id="timebar"></i></div>
    <div class="q" id="question"></div>
    <div class="opts" id="opts"></div>
  </section>
  <section id="done" class="hidden">
    <h1>Round complete!</h1>
    <div class="big" id="final"></div>
    <p id="msg"></p>
    <button class="primary" id="again">Play again</button>
  </section>
</main>
<script>
// ===== 1. Configure your game =====================================
var GAME_TITLE = "Capital Cities Sprint";
var SECONDS = 60;
// Each question: prompt, options (2–4) and the index of the right option.
var QUESTIONS = [
  { prompt: "Capital of India?", options: ["Mumbai", "New Delhi", "Kolkata", "Chennai"], answer: 1 },
  { prompt: "Capital of Japan?", options: ["Kyoto", "Osaka", "Tokyo", "Nagoya"], answer: 2 },
  { prompt: "Capital of France?", options: ["Paris", "Lyon", "Nice", "Marseille"], answer: 0 },
  { prompt: "Capital of Australia?", options: ["Sydney", "Melbourne", "Perth", "Canberra"], answer: 3 },
  { prompt: "Capital of Kenya?", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"], answer: 0 }
];

// ===== 2. Game logic ===============================================
(function () {
  var i = 0, score = 0, left = SECONDS, timer = null, locked = false;
  function $(id) { return document.getElementById(id); }
  function show(id) { ["start", "play", "done"].forEach(function (s) { $(s).classList.toggle("hidden", s !== id); }); }
  $("title").textContent = GAME_TITLE;

  function render() {
    var q = QUESTIONS[i]; locked = false;
    $("qnum").textContent = "Question " + (i + 1) + " / " + QUESTIONS.length;
    $("score").textContent = "Score " + score;
    $("question").textContent = q.prompt;
    var box = $("opts"); box.innerHTML = "";
    q.options.forEach(function (text, idx) {
      var b = document.createElement("button");
      b.textContent = text;
      b.onclick = function () { choose(b, idx); };
      box.appendChild(b);
    });
  }
  function choose(btn, idx) {
    if (locked) return; locked = true;
    var right = idx === QUESTIONS[i].answer;
    if (right) score++;
    btn.classList.add(right ? "right" : "wrong");
    setTimeout(function () { i++; if (i >= QUESTIONS.length) finish(); else render(); }, 400);
  }
  function tick() {
    left--; $("time").textContent = left + "s";
    $("timebar").style.width = (left / SECONDS * 100) + "%";
    if (left <= 0) finish();
  }
  function start() {
    i = 0; score = 0; left = SECONDS;
    $("time").textContent = left + "s"; $("timebar").style.width = "100%";
    show("play"); render();
    clearInterval(timer); timer = setInterval(tick, 1000);
  }
  function finish() {
    clearInterval(timer); show("done");
    $("final").textContent = score + " / " + QUESTIONS.length;
    $("msg").textContent = score / QUESTIONS.length >= 0.6 ? "Great job — lesson complete!" : "Nice try! Play again to improve.";
    // ===== 3. Report the score to Lucous ============================
    window.parent.postMessage({ type: "LUCOUS_SCORE", score: score, maxScore: QUESTIONS.length }, "*");
  }
  $("go").onclick = start;
  $("again").onclick = start;
})();
</script>
</body>
</html>
`;
