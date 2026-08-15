// ---------------------------------------------------------------------------
// Workout Buddy — goal selection, daily routine generator, interval timer
// ---------------------------------------------------------------------------

const GOALS = [
  { id: 'strength',   label: 'Strength',           emoji: '🏋️' },
  { id: 'cardio',     label: 'Cardio',              emoji: '🏃' },
  { id: 'glutes_legs',label: 'Glutes & Legs',       emoji: '🦵' },
  { id: 'upper_core', label: 'Upper Body & Core',   emoji: '💪' },
  { id: 'full_body',  label: 'Full Body',           emoji: '⚡' },
  { id: 'recovery',   label: 'Recovery',            emoji: '🧘' },
];

// Every exercise carries a `timer` preset {work, rest, rounds} (seconds) so it
// can be sent straight to the countdown timer below.
const WARMUPS = [
  { name: 'Treadmill Warm-up', kind: 'cardio', duration: '5 min', timer: { work: 300, rest: 0, rounds: 1 } },
  { name: 'Bike Warm-up',      kind: 'cardio', duration: '5 min', timer: { work: 300, rest: 0, rounds: 1 } },
  { name: 'Rowing Warm-up',    kind: 'cardio', duration: '5 min', timer: { work: 300, rest: 0, rounds: 1 } },
];

const POOLS = {
  strength: [
    { name: 'Chest Press',            kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Lat Pulldown',           kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Seated Row',             kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Shoulder Press',         kind: 'strength', sets: 2, reps: '10-12' },
    { name: 'Leg Press',              kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Biceps Curl Machine',    kind: 'strength', sets: 2, reps: '12' },
    { name: 'Triceps Press',          kind: 'strength', sets: 2, reps: '12' },
    { name: 'Leg Extension',          kind: 'strength', sets: 2, reps: '10-12' },
    { name: 'Seated Leg Curl',        kind: 'strength', sets: 3, reps: '10-12' },
  ],
  cardio: [
    { name: 'Treadmill Intervals', kind: 'interval', duration: '10 min', note: '1 min brisk / 1 min easy', timer: { work: 60, rest: 60, rounds: 5 } },
    { name: 'Stair Climber',       kind: 'cardio',   duration: '10 min', timer: { work: 600, rest: 0, rounds: 1 } },
    { name: 'Incline Treadmill',   kind: 'cardio',   duration: '12 min', timer: { work: 720, rest: 0, rounds: 1 } },
    { name: 'Stationary Bike',     kind: 'cardio',   duration: '15 min', timer: { work: 900, rest: 0, rounds: 1 } },
    { name: 'Rowing Machine',      kind: 'cardio',   duration: '10 min', timer: { work: 600, rest: 0, rounds: 1 } },
    { name: 'Jump Rope Intervals', kind: 'interval', duration: '8 min',  note: '30 sec on / 30 sec off', timer: { work: 30, rest: 30, rounds: 8 } },
  ],
  glutes_legs: [
    { name: 'Leg Press',        kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Hip Abductor',     kind: 'strength', sets: 3, reps: '12-15' },
    { name: 'Glute Kickback',   kind: 'strength', sets: 3, reps: '10-12 each leg' },
    { name: 'Seated Leg Curl',  kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Hip Adductor',     kind: 'strength', sets: 2, reps: '12-15' },
    { name: 'Leg Extension',    kind: 'strength', sets: 2, reps: '10-12' },
    { name: 'Stair Climber',    kind: 'cardio',   duration: '10 min', timer: { work: 600, rest: 0, rounds: 1 } },
  ],
  upper_core: [
    { name: 'Chest Press',               kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Lat Pulldown',              kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Seated Row',                kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Shoulder Press',            kind: 'strength', sets: 2, reps: '10-12' },
    { name: 'Abdominal Crunch Machine',  kind: 'strength', sets: 3, reps: '12-15' },
    { name: 'Biceps Curl Machine',       kind: 'strength', sets: 2, reps: '12' },
    { name: 'Triceps Press',             kind: 'strength', sets: 2, reps: '12' },
  ],
  full_body: [
    { name: 'Leg Press',        kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Chest Press',      kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Lat Pulldown',     kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Hip Abductor',     kind: 'strength', sets: 3, reps: '12-15' },
    { name: 'Seated Row',       kind: 'strength', sets: 3, reps: '10-12' },
    { name: 'Glute Kickback',   kind: 'strength', sets: 3, reps: '10-12 each leg' },
    { name: 'Stair Climber',    kind: 'cardio',   duration: '10 min', timer: { work: 600, rest: 0, rounds: 1 } },
  ],
  recovery: [
    { name: 'Easy Walk',          kind: 'cardio',    duration: '15 min', timer: { work: 900, rest: 0, rounds: 1 } },
    { name: 'Easy Bike Ride',     kind: 'cardio',    duration: '15 min', timer: { work: 900, rest: 0, rounds: 1 } },
    { name: 'Full-Body Stretch',  kind: 'recovery',  duration: '10 min', timer: { work: 600, rest: 0, rounds: 1 } },
    { name: 'Foam Rolling',       kind: 'recovery',  duration: '8 min',  timer: { work: 480, rest: 0, rounds: 1 } },
    { name: 'Light Mobility Work',kind: 'recovery',  duration: '10 min', timer: { work: 600, rest: 0, rounds: 1 } },
  ],
};

// ---------------------------------------------------------------------------
// Goal selector
// ---------------------------------------------------------------------------

let selectedGoal = null;

const goalGrid = document.getElementById('goal-grid');
const generateBtn = document.getElementById('generate-btn');
const regenerateBtn = document.getElementById('regenerate-btn');
const routineSection = document.getElementById('routine-section');
const routineList = document.getElementById('routine-list');

GOALS.forEach((goal) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.goal = goal.id;
  btn.className = 'goal-btn flex flex-col items-center gap-1 border border-slate-800 bg-slate-800/50 rounded-xl py-3 px-2 text-sm font-medium text-slate-300 hover:border-emerald-500/60 transition';
  btn.innerHTML = `<span class="text-2xl">${goal.emoji}</span><span>${goal.label}</span>`;
  btn.addEventListener('click', () => selectGoal(goal.id));
  goalGrid.appendChild(btn);
});

function selectGoal(goalId) {
  selectedGoal = goalId;
  document.querySelectorAll('.goal-btn').forEach((btn) => {
    const active = btn.dataset.goal === goalId;
    btn.classList.toggle('border-emerald-500', active);
    btn.classList.toggle('bg-emerald-500/10', active);
    btn.classList.toggle('text-emerald-300', active);
  });
  generateBtn.disabled = false;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateRoutine() {
  if (!selectedGoal) return;
  const pool = POOLS[selectedGoal];
  const warmup = pickRandom(WARMUPS);
  const picks = shuffle(pool).slice(0, Math.min(3, pool.length));
  renderRoutine(warmup, picks);
}

function exerciseSubtitle(ex) {
  if (ex.kind === 'strength') return `${ex.sets} sets × ${ex.reps} reps`;
  if (ex.kind === 'interval') return `${ex.duration} — ${ex.note}`;
  return ex.duration;
}

function timerLabel(ex) {
  if (ex.kind === 'strength') return '⏱ Rest 60s';
  if (ex.kind === 'interval') return '⏱ Load interval';
  return '⏱ Start timer';
}

function renderRoutine(warmup, picks) {
  routineSection.classList.remove('hidden');
  routineList.innerHTML = '';

  const makeCard = (ex, label) => {
    const card = document.createElement('div');
    card.className = 'flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3';
    card.innerHTML = `
      <button class="check-toggle shrink-0 w-6 h-6 rounded-md border-2 border-slate-600 hover:border-emerald-400 transition"></button>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold uppercase tracking-wide text-emerald-400">${label}</span>
        </div>
        <p class="font-semibold text-slate-100 ex-name truncate">${ex.name}</p>
        <p class="text-sm text-slate-400">${exerciseSubtitle(ex)}</p>
      </div>
      <button class="timer-load-btn shrink-0 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg font-medium">${timerLabel(ex)}</button>
    `;
    card.querySelector('.check-toggle').addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const done = btn.classList.toggle('bg-emerald-500');
      btn.classList.toggle('border-emerald-500', done);
      card.querySelector('.ex-name').classList.toggle('line-through', done);
      card.querySelector('.ex-name').classList.toggle('text-slate-500', done);
    });
    card.querySelector('.timer-load-btn').addEventListener('click', () => {
      loadTimerPreset(ex.timer);
      document.getElementById('work-input').closest('section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return card;
  };

  routineList.appendChild(makeCard(warmup, 'Warm-up'));
  picks.forEach((ex, i) => routineList.appendChild(makeCard(ex, `Workout ${i + 1}`)));
}

generateBtn.addEventListener('click', generateRoutine);
regenerateBtn.addEventListener('click', generateRoutine);

// ---------------------------------------------------------------------------
// Interval countdown timer
// ---------------------------------------------------------------------------

const workInput = document.getElementById('work-input');
const restInput = document.getElementById('rest-input');
const roundsInput = document.getElementById('rounds-input');
const timerDisplay = document.getElementById('timer-display');
const timerPhase = document.getElementById('timer-phase');
const timerRound = document.getElementById('timer-round');
const timerRing = document.getElementById('timer-ring');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');

const RING_CIRCUMFERENCE = 565.48;

const timer = {
  phase: 'idle', // idle | work | rest | done
  remaining: 30,
  phaseTotal: 30,
  round: 1,
  totalRounds: 1,
  workSec: 30,
  restSec: 15,
  running: false,
  intervalId: null,
};

let audioCtx = null;
function beep(freq = 880, duration = 150) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration / 1000);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration / 1000);
  } catch (e) {
    // Web Audio unavailable — fail silently, timer still works visually.
  }
}

function readInputs() {
  timer.workSec = Math.max(1, parseInt(workInput.value, 10) || 30);
  timer.restSec = Math.max(0, parseInt(restInput.value, 10) || 0);
  timer.totalRounds = Math.max(1, parseInt(roundsInput.value, 10) || 1);
}

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateDisplay() {
  timerDisplay.textContent = formatTime(Math.max(0, timer.remaining));
  timerRound.textContent = `Round ${timer.round} / ${timer.totalRounds}`;

  const phaseLabels = { idle: 'Ready', work: 'Work', rest: 'Rest', done: 'Done!' };
  timerPhase.textContent = phaseLabels[timer.phase];

  timerRing.classList.toggle('text-emerald-400', timer.phase !== 'rest');
  timerRing.classList.toggle('text-amber-400', timer.phase === 'rest');

  const fraction = timer.phaseTotal > 0 ? timer.remaining / timer.phaseTotal : 0;
  timerRing.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, fraction))));
}

function loadTimerPreset(preset) {
  if (!preset) return;
  stopTimer();
  workInput.value = preset.work;
  restInput.value = preset.rest;
  roundsInput.value = preset.rounds;
  resetTimerState();
}

function resetTimerState() {
  readInputs();
  timer.phase = 'idle';
  timer.round = 1;
  timer.phaseTotal = timer.workSec;
  timer.remaining = timer.workSec;
  updateDisplay();
  startBtn.textContent = 'Start';
  startBtn.disabled = false;
  pauseBtn.disabled = true;
}

function tick() {
  timer.remaining -= 1;

  if (timer.remaining < 0) {
    if (timer.phase === 'work' && timer.restSec > 0) {
      timer.phase = 'rest';
      timer.phaseTotal = timer.restSec;
      timer.remaining = timer.restSec - 1;
      beep(660, 180);
    } else {
      if (timer.round >= timer.totalRounds) {
        finishTimer();
        return;
      }
      timer.round += 1;
      timer.phase = 'work';
      timer.phaseTotal = timer.workSec;
      timer.remaining = timer.workSec - 1;
      beep(880, 180);
    }
  }
  updateDisplay();
}

function startTimer() {
  if (timer.running) return;
  if (timer.phase === 'idle' || timer.phase === 'done') {
    readInputs();
    timer.phase = 'work';
    timer.round = 1;
    timer.phaseTotal = timer.workSec;
    timer.remaining = timer.workSec;
  }
  timer.running = true;
  startBtn.textContent = 'Resume';
  startBtn.disabled = true;
  pauseBtn.disabled = false;
  workInput.disabled = restInput.disabled = roundsInput.disabled = true;
  timer.intervalId = setInterval(tick, 1000);
  updateDisplay();
}

function pauseTimer() {
  if (!timer.running) return;
  clearInterval(timer.intervalId);
  timer.running = false;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
}

function stopTimer() {
  clearInterval(timer.intervalId);
  timer.running = false;
  workInput.disabled = restInput.disabled = roundsInput.disabled = false;
}

function finishTimer() {
  stopTimer();
  timer.phase = 'done';
  timer.remaining = 0;
  beep(988, 220);
  setTimeout(() => beep(1318, 300), 220);
  updateDisplay();
  startBtn.textContent = 'Start';
  startBtn.disabled = false;
  pauseBtn.disabled = true;
}

function resetTimer() {
  stopTimer();
  resetTimerState();
}

startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);
[workInput, restInput, roundsInput].forEach((input) => {
  input.addEventListener('change', () => {
    if (timer.phase === 'idle') resetTimerState();
  });
});

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const [work, rest, rounds] = btn.dataset.preset.split(',').map(Number);
    loadTimerPreset({ work, rest, rounds });
  });
});

resetTimerState();
