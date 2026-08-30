(function () {
"use strict";

const HS_KEY = "quizmaster_highscores";
const CIRC = 2 * Math.PI * 24; // r=24

/* STATE */
let state = {
  difficulty: "medium",
  categoryKey: null,
  questions: [],       // shuffled-answer versions for this run
  index: 0,
  score: 0,
  correctCount: 0,
  incorrectCount: 0,
  timedOutCount: 0,
  answers: [],          // {question, options, correctIndex, selectedIndex, timedOut}
  answered: false,
  timerInterval: null,
  timeLeftMs: 0,
  totalTimeMs: 0
};

/* HELPERS */
function $(sel){ return document.querySelector(sel); }
function $all(sel){ return Array.from(document.querySelectorAll(sel)); }
function show(id){
  $all(".screen").forEach(s => s.classList.add("hidden"));
  $(id).classList.remove("hidden");
  window.scrollTo({top:0, behavior:"instant" in window ? "instant" : "auto"});
}
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}
function letterFor(i){ return ["A","B","C","D"][i]; }
function todayStr(){
  const d = new Date();
  return d.toISOString().slice(0,10);
}

/* AUDIO (WebAudio synth — no external files needed) */
let audioCtx = null;
function ensureAudio(){
  if(!audioCtx){
    try{ audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ audioCtx = null; }
  }
  if(audioCtx && audioCtx.state === "suspended"){ audioCtx.resume(); }
}
function playTone(freq, start, dur, type, gainPeak){
  if(!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, audioCtx.currentTime + start);
  gain.gain.linearRampToValueAtTime(gainPeak || 0.14, audioCtx.currentTime + start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + start + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(audioCtx.currentTime + start);
  osc.stop(audioCtx.currentTime + start + dur + 0.02);
}
function sndCorrect(){ playTone(523.25,0,0.12,"sine"); playTone(783.99,0.1,0.18,"sine"); }
function sndWrong(){ playTone(220,0,0.1,"sawtooth",0.09); playTone(160,0.08,0.22,"sawtooth",0.09); }
function sndTick(){ playTone(880,0,0.05,"square",0.05); }
function sndFanfare(){
  [523.25,659.25,783.99,1046.5].forEach((f,i)=> playTone(f, i*0.12, 0.25, "triangle", 0.11));
}

/* HOME SCREEN */
function renderCategories(){
  const wrap = $("#categories");
  wrap.innerHTML = "";
  Object.keys(CATEGORIES).forEach(key=>{
    const cat = CATEGORIES[key];
    const card = document.createElement("div");
    card.className = "cat-card";
    card.style.setProperty("--cat-color", cat.color);
    card.innerHTML = `
      <div class="cat-icon">${cat.icon}</div>
      <div class="cat-name">${cat.name}</div>
      <div class="cat-count">${cat.questions.length} QUESTIONS</div>
      <span class="cat-start">Start</span>
    `;
    card.addEventListener("click", ()=> startQuiz(key));
    wrap.appendChild(card);
  });
}

function setDifficulty(diff){
  state.difficulty = diff;
  $all(".diff-btn").forEach(b=> b.classList.toggle("active", b.dataset.diff === diff));
  const d = DIFFICULTY[diff];
  $("#diff-meta").innerHTML = `${d.desc} · <span>×${d.mult}</span> score multiplier`;
}

$all(".diff-btn").forEach(b=>{
  b.addEventListener("click", ()=> setDifficulty(b.dataset.diff));
});

$("#btn-goto-highscores").addEventListener("click", ()=> gotoHighScores(null));

/* QUIZ FLOW */
function startQuiz(categoryKey){
  ensureAudio();
  state.categoryKey = categoryKey;
  const cat = CATEGORIES[categoryKey];
  state.questions = cat.questions.map(q=>{
    const optionOrder = shuffle(q.answers.map((_,i)=>i));
    const options = optionOrder.map(i=> q.answers[i]);
    const correctIndex = optionOrder.indexOf(q.correct);
    return { question: q.question, options, correctIndex };
  });
  state.index = 0;
  state.score = 0;
  state.correctCount = 0;
  state.incorrectCount = 0;
  state.timedOutCount = 0;
  state.answers = [];
  document.documentElement.style.setProperty("--current-cat-color", cat.color);
  $("#quiz-cat-name").textContent = cat.name;
  show("#screen-quiz");
  renderQuestion();
}

function updateHeaderScore(){
  $("#quiz-score").textContent = `${state.correctCount}/${state.questions.length}`;
}

function renderQuestion(){
  clearInterval(state.timerInterval);
  state.answered = false;
  const q = state.questions[state.index];
  const total = state.questions.length;

  $("#question-counter").textContent = `Question ${state.index+1} of ${total}`;
  $("#progress-fill").style.width = `${(state.index/total)*100}%`;
  updateHeaderScore();

  // re-trigger slide-in animation
  const card = $("#question-card");
  card.style.animation = "none";
  void card.offsetWidth;
  card.style.animation = "";

  $("#question-text").textContent = q.question;
  const grid = $("#answers-grid");
  grid.innerHTML = "";
  q.options.forEach((opt, i)=>{
    const btn = document.createElement("button");
    btn.className = "answer-btn";
    btn.innerHTML = `<span class="answer-letter">${letterFor(i)}</span><span>${opt}</span>`;
    btn.addEventListener("click", ()=> selectAnswer(i));
    grid.appendChild(btn);
  });

  startTimer();
}

function startTimer(){
  const d = DIFFICULTY[state.difficulty];
  state.totalTimeMs = d.time * 1000;
  state.timeLeftMs = state.totalTimeMs;
  const ring = $("#timer-ring-fg");
  const ringBox = $("#timer-ring-box");
  const numEl = $("#timer-num");
  ringBox.classList.remove("warning");
  let lastSecondTick = Math.ceil(state.timeLeftMs/1000);

  ring.style.strokeDasharray = CIRC.toFixed(1);
  ring.style.strokeDashoffset = "0";
  numEl.textContent = lastSecondTick;

  const tickMs = 100;
  state.timerInterval = setInterval(()=>{
    state.timeLeftMs -= tickMs;
    if(state.timeLeftMs < 0) state.timeLeftMs = 0;
    const frac = state.timeLeftMs / state.totalTimeMs;
    ring.style.strokeDashoffset = (CIRC * (1-frac)).toFixed(1);
    const secondsLeft = Math.ceil(state.timeLeftMs/1000);
    numEl.textContent = secondsLeft;
    if(secondsLeft <= 5){
      ringBox.classList.add("warning");
      if(secondsLeft !== lastSecondTick && secondsLeft > 0){ sndTick(); }
    }
    lastSecondTick = secondsLeft;

    if(state.timeLeftMs <= 0){
      clearInterval(state.timerInterval);
      handleTimeout();
    }
  }, tickMs);
}

function selectAnswer(i){
  if(state.answered) return;
  state.answered = true;
  clearInterval(state.timerInterval);
  const q = state.questions[state.index];
  const correct = i === q.correctIndex;
  lockAnswers(i, q.correctIndex, false);

  if(correct){
    state.correctCount++;
    const d = DIFFICULTY[state.difficulty];
    state.score += Math.round(100 * d.mult);
    sndCorrect();
  } else {
    state.incorrectCount++;
    sndWrong();
  }
  updateHeaderScore();

  state.answers.push({
    question: q.question, options: q.options,
    correctIndex: q.correctIndex, selectedIndex: i, timedOut: false
  });

  setTimeout(nextQuestion, 2000);
}

function handleTimeout(){
  if(state.answered) return;
  state.answered = true;
  const q = state.questions[state.index];
  lockAnswers(-1, q.correctIndex, true);
  state.timedOutCount++;
  state.incorrectCount++;
  sndWrong();
  updateHeaderScore();

  state.answers.push({
    question: q.question, options: q.options,
    correctIndex: q.correctIndex, selectedIndex: -1, timedOut: true
  });

  setTimeout(nextQuestion, 2000);
}

function lockAnswers(selectedIndex, correctIndex, timedOut){
  const btns = $all("#answers-grid .answer-btn");
  btns.forEach((b,i)=>{
    b.disabled = true;
    if(i === correctIndex){
      b.classList.add("correct");
    } else if(i === selectedIndex && i !== correctIndex){
      b.classList.add("wrong");
    } else {
      b.classList.add("dim");
    }
  });
}

function nextQuestion(){
  if(state.index + 1 < state.questions.length){
    state.index++;
    renderQuestion();
  } else {
    $("#progress-fill").style.width = "100%";
    finishQuiz();
  }
}

/* RESULTS */
function gradeFor(pct){
  if(pct >= 80) return "A";
  if(pct >= 60) return "B";
  if(pct >= 40) return "C";
  return "F";
}

function finishQuiz(){
  sndFanfare();
  const total = state.questions.length;
  const pct = Math.round((state.correctCount/total)*100);
  const grade = gradeFor(pct);
  const cat = CATEGORIES[state.categoryKey];
  const d = DIFFICULTY[state.difficulty];

  $("#results-cat-eyebrow").textContent = `${cat.name} · ${d.label}`;
  $("#results-points").textContent = state.score;
  $("#stat-correct").textContent = state.correctCount;
  $("#stat-incorrect").textContent = state.incorrectCount - state.timedOutCount >= 0 ? (state.incorrectCount) : state.incorrectCount;
  $("#stat-incorrect").textContent = Math.max(0, state.incorrectCount - state.timedOutCount);
  $("#stat-timedout").textContent = state.timedOutCount;

  const badge = $("#grade-badge");
  badge.textContent = grade;
  badge.className = "grade-badge grade-" + grade;

  animateScoreCount(state.correctCount, total);

  show("#screen-results");

  askNameAndSave(pct, grade);
  renderMiniLeaderboard();

  if(grade === "A"){ launchConfetti(); }
}

function animateScoreCount(target, total){
  const el = $("#results-score");
  const dur = 700;
  const startTime = performance.now();
  function frame(now){
    const t = Math.min(1, (now-startTime)/dur);
    const eased = 1 - Math.pow(1-t, 3);
    const val = Math.round(eased * target);
    el.textContent = `You scored ${val}/${total}`;
    if(t < 1) requestAnimationFrame(frame);
    else el.textContent = `You scored ${target}/${total}`;
  }
  requestAnimationFrame(frame);
}

/* ---- name prompt modal ---- */
function askNameAndSave(pct, grade){
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal-box">
      <h3>Nice run! 🎉</h3>
      <p>Enter your name to save this score to the leaderboard.</p>
      <input type="text" id="name-input" maxlength="18" placeholder="Your name" autocomplete="off" />
      <button class="btn btn-primary" id="name-save-btn" style="width:100%;">Save Score</button>
    </div>
  `;
  document.body.appendChild(overlay);
  const input = overlay.querySelector("#name-input");
  input.focus();

  function save(){
    let name = input.value.trim();
    if(!name) name = "Player";
    name = name.slice(0,18);
    const entry = {
      name,
      score: state.correctCount,
      total: state.questions.length,
      category: CATEGORIES[state.categoryKey].name,
      categoryKey: state.categoryKey,
      difficulty: DIFFICULTY[state.difficulty].label,
      points: state.score,
      date: todayStr()
    };
    saveHighScore(entry);
    overlay.remove();
    renderMiniLeaderboard();
  }
  overlay.querySelector("#name-save-btn").addEventListener("click", save);
  input.addEventListener("keydown", e=>{ if(e.key === "Enter") save(); });
}

function getHighScores(){
  try{
    const raw = localStorage.getItem(HS_KEY);
    return raw ? JSON.parse(raw) : [];
  }catch(e){ return []; }
}
function saveHighScore(entry){
  const list = getHighScores();
  list.push(entry);
  list.sort((a,b)=> b.points - a.points || b.score - a.score);
  const top10 = list.slice(0,10);
  try{ localStorage.setItem(HS_KEY, JSON.stringify(top10)); }catch(e){}
}

function renderMiniLeaderboard(){
  const cat = CATEGORIES[state.categoryKey];
  $("#mini-lb-cat").textContent = cat.name;
  const list = getHighScores().filter(e=> e.categoryKey === state.categoryKey).slice(0,5);
  const wrap = $("#mini-lb-list");
  if(list.length === 0){
    wrap.innerHTML = `<div class="lb-empty">No scores yet for this category — be the first!</div>`;
    return;
  }
  wrap.innerHTML = list.map((e,i)=>`
    <div class="lb-row">
      <span class="lb-rank">${i+1}</span>
      <span class="lb-name">${escapeHtml(e.name)}</span>
      <span class="lb-score">${e.score}/${e.total} · ${e.points}pts</span>
    </div>
  `).join("");
}

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

/* REVIEW SCREEN */
$("#btn-review-answers").addEventListener("click", ()=>{
  renderReview();
  show("#screen-review");
});
$("#btn-review-back").addEventListener("click", ()=> show("#screen-results"));

function renderReview(){
  const wrap = $("#review-list");
  wrap.innerHTML = state.answers.map((a,i)=>{
    const isCorrect = !a.timedOut && a.selectedIndex === a.correctIndex;
    const badge = a.timedOut ? `<span class="review-badge timeout">TIMED OUT</span>`
      : isCorrect ? `<span class="review-badge correct">CORRECT</span>`
      : `<span class="review-badge wrong">INCORRECT</span>`;
    const yourAnswerText = a.timedOut ? "No answer (time expired)" : a.options[a.selectedIndex];
    const yourAnswerClass = a.timedOut ? "" : (isCorrect ? "correct-text" : "wrong-text");
    return `
      <div class="review-item">
        <div class="review-q-top">
          <span class="review-q-num">Question ${i+1} of ${state.answers.length}</span>
          ${badge}
        </div>
        <div class="review-qtext">${escapeHtml(a.question)}</div>
        <div class="review-line your-answer"><span class="lbl">Your answer:</span><span class="val ${yourAnswerClass}">${escapeHtml(yourAnswerText)}</span></div>
        <div class="review-line correct-answer"><span class="lbl">Correct answer:</span><span class="val">${escapeHtml(a.options[a.correctIndex])}</span></div>
      </div>
    `;
  }).join("");
}

/* NAVIGATION BUTTONS */
$("#btn-play-again").addEventListener("click", ()=> startQuiz(state.categoryKey));
$("#btn-choose-category").addEventListener("click", ()=>{
  renderCategories();
  show("#screen-home");
});

/* HIGH SCORES SCREEN */
let hsFilter = "all";
function gotoHighScores(){
  hsFilter = "all";
  renderHighScoresFilter();
  renderHighScoresTable();
  show("#screen-highscores");
}
function renderHighScoresFilter(){
  const wrap = $("#hs-filter");
  const cats = [{key:"all", name:"All Categories"}, ...Object.keys(CATEGORIES).map(k=>({key:k, name:CATEGORIES[k].name}))];
  wrap.innerHTML = "";
  cats.forEach(c=>{
    const btn = document.createElement("button");
    btn.textContent = c.name;
    btn.className = hsFilter === c.key ? "active" : "";
    btn.addEventListener("click", ()=>{ hsFilter = c.key; renderHighScoresFilter(); renderHighScoresTable(); });
    wrap.appendChild(btn);
  });
}
function renderHighScoresTable(){
  let list = getHighScores();
  if(hsFilter !== "all"){ list = list.filter(e=> e.categoryKey === hsFilter); }
  list = list.slice().sort((a,b)=> b.points - a.points || b.score - a.score).slice(0,10);
  const table = $("#hs-table");
  if(list.length === 0){
    table.innerHTML = `<div class="hs-empty">No high scores yet. Play a quiz to get on the board!</div>`;
    return;
  }
  const medals = ["gold","silver","bronze"];
  table.innerHTML = `
    <div class="hs-row head"><span></span><span>Player</span><span>Category</span><span>Date</span><span>Points</span></div>
    ${list.map((e,i)=>`
      <div class="hs-row">
        <span class="hs-rank ${medals[i]||''}">${i+1}</span>
        <span class="hs-name">${escapeHtml(e.name)}<div class="hs-cat">${e.score}/${e.total} · ${e.difficulty||''}</div></span>
        <span class="hs-cat">${escapeHtml(e.category)}</span>
        <span class="hs-date">${e.date}</span>
        <span class="hs-pts">${e.points}</span>
      </div>
    `).join("")}
  `;
}
$("#btn-hs-back").addEventListener("click", ()=>{ renderCategories(); show("#screen-home"); });

/* CONFETTI (grade A celebration) */
function launchConfetti(){
  const canvas = $("#confetti-canvas");
  const ctx = canvas.getContext("2d");
  function resize(){ canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize();
  const colors = ["#e8a33d","#c1453a","#3fa34d","#f5f1e8","#f2c778"];
  const pieces = Array.from({length:90}).map(()=>({
    x: Math.random()*canvas.width,
    y: -20 - Math.random()*canvas.height*0.4,
    r: 4 + Math.random()*5,
    vy: 2 + Math.random()*3,
    vx: -1.5 + Math.random()*3,
    color: colors[Math.floor(Math.random()*colors.length)],
    rot: Math.random()*360,
    vr: -6 + Math.random()*12
  }));
  let frames = 0;
  const maxFrames = 220;
  function draw(){
    frames++;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    pieces.forEach(p=>{
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(p.rot*Math.PI/180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.r/2,-p.r/2,p.r,p.r*1.6);
      ctx.restore();
    });
    if(frames < maxFrames){ requestAnimationFrame(draw); }
    else { ctx.clearRect(0,0,canvas.width,canvas.height); }
  }
  requestAnimationFrame(draw);
  window.addEventListener("resize", resize, {once:true});
}

/* INIT */
renderCategories();
show("#screen-home");

})();
