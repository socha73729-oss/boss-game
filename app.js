let state = {
  money: 0, totalEarned: 0, baseClick: 10, baseSec: 0, health: 100, mood: 100,
  lvl: 1, xp: 0, soundOn: true, totalClicks: 0, crowns: 0,
  jobId: 0, houseId: 0, carId: 0, bizLevels: {}, skillLevels: {}, friendsOwned: {},
  stocksOwned: {}, claimedAch: {}, claimedQuests: {}, qClicks: 0, qBiz: 0, qStock: 0,
  nextGiftTime: 0, dailyDay: 1, dailyClaimed: false, adBoost: 1, lastSaveTime: Date.now()
};
let currentEvent = null, bubbleTimer = null, stockPrices = {};
let comboCharge = 0, lastTapTime = 0, wheelAngle = 0;

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let actx = null;

function playTone(freq, type, dur) {
  if (!state.soundOn) return;
  try {
    if (!actx) actx = new AudioCtx();
    const osc = actx.createOscillator(), gain = actx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, actx.currentTime);
    gain.gain.setValueAtTime(0.08, actx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    osc.connect(gain); gain.connect(actx.destination);
    osc.start(); osc.stop(actx.currentTime + dur);
  } catch (e) {}
}

function showToast(msg) {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast'; el.innerText = msg; box.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function spawnConfetti() {
  const icons = ['💰', '💵', '✨', '👑', '🔥'];
  for (let i = 0; i < 18; i++) {
    const p = document.createElement('div');
    p.className = 'particle'; p.innerText = icons[Math.floor(Math.random() * icons.length)];
    p.style.left = '50%'; p.style.top = '45%';
    const angle = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 140;
    p.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    p.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    document.body.appendChild(p); setTimeout(() => p.remove(), 900);
  }
}

function toggleSound() { state.soundOn = !state.soundOn; document.getElementById('sound-btn').innerText = state.soundOn ? '🔊' : '🔇'; saveGame(); }
function formatNum(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + ' млрд';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + ' млн';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + ' тыс.';
  return Math.floor(n).toLocaleString('ru-RU');
}
function getPrestigeMult() { return 1 + (state.crowns || 0); }
function getGlobalMult() {
  let fMult = 0;
  FRIENDS.forEach(f => { if ((state.friendsOwned || {})[f.id]) fMult += f.mult; });
  return getPrestigeMult() * (1 + fMult);
}
function getComboMult() { return comboCharge >= 80 ? 2.5 : (comboCharge >= 40 ? 1.5 : 1); }

const saved = localStorage.getItem('bossPathRuStoreV19');
if (saved) {
  state = { ...state, ...JSON.parse(saved) };
  if (!state.bizLevels) state.bizLevels = {};
  if (!state.skillLevels) state.skillLevels = {};
  if (!state.friendsOwned) state.friendsOwned = {};
  if (!state.stocksOwned) state.stocksOwned = {};
  if (!state.claimedAch) state.claimedAch = {};
  if (!state.claimedQuests) state.claimedQuests = {};
  if (!state.lvl) { state.lvl = 1; state.xp = 0; }
  if (!state.crowns) state.crowns = 0;
  if (!state.dailyDay) state.dailyDay = 1;
  state.adBoost = 1;
  const now = Date.now();
  const diffSec = Math.floor((now - (state.lastSaveTime || now)) / 1000);
  if (diffSec > 20 && getTotalSec() > 0) {
    const offlineEarned = Math.min(diffSec, 10800) * getTotalSec() * getGlobalMult();
    state.money += offlineEarned; state.totalEarned = (state.totalEarned || 0) + offlineEarned;
    setTimeout(() => showOfflineModal(offlineEarned), 1100);
  }
}
STOCKS.forEach(s => { stockPrices[s.id] = { price: s.basePrice, diff: 0 }; });
function updateStocks() {
  STOCKS.forEach(s => {
    const oldP = stockPrices[s.id].price;
    const change = Math.floor(oldP * (Math.random() * 0.24 - 0.12));
    stockPrices[s.id] = { price: Math.max(s.min, Math.min(s.max, oldP + change)), diff: 0 };
    stockPrices[s.id].diff = stockPrices[s.id].price - oldP;
  });
  if (document.getElementById('tab-market').classList.contains('active')) renderLists();
}

function getXpMax() { return state.lvl * 100; }
function addXp(amount) {
  state.xp += amount;
  while (state.xp >= getXpMax()) {
    state.xp -= getXpMax(); state.lvl += 1;
    const bonus = (state.lvl * 150 + state.baseClick * 5) * getGlobalMult();
    state.money += bonus; state.totalEarned += bonus;
    spawnConfetti(); showToast('🎉 Новый ' + state.lvl + ' уровень! +' + formatNum(bonus) + ' ₽');
  }
}

function showSpeech(text) {
  const b = document.getElementById('speech-bubble');
  b.innerText = text; b.classList.add('show');
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.remove('show'), 4500);
}
function getBizCost(biz) { return Math.floor(biz.baseCost * Math.pow(1.15, state.bizLevels[biz.id] || 0)); }
function getTotalSec() {
  let bizSec = 0; BUSINESSES.forEach(b => { bizSec += (state.bizLevels[b.id] || 0) * b.sec; });
  return state.baseSec + bizSec;
}
function saveGame() { state.lastSaveTime = Date.now(); localStorage.setItem('bossPathRuStoreV19', JSON.stringify(state)); }
function switchTab(tabName, el) {
  playTone(440, 'sine', 0.05);
  document.querySelectorAll('.tab-page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('tab-' + tabName).classList.add('active');
  el.classList.add('active'); renderLists();
}

function openStatsModal() {
  document.getElementById('modal-title').innerText = '📊 Статистика Босса';
  document.getElementById('modal-text').innerHTML = 'Всего заработано: <b>' + formatNum(state.totalEarned || state.money) + ' ₽</b><br>Кликов: <b>' + state.totalClicks + '</b> | Уровень: <b>' + state.lvl + '</b> | Короны: <b>' + (state.crowns || 0) + ' 👑</b>';
  document.getElementById('modal-choices').innerHTML = '<button class="choice-btn" style="text-align:center;" onclick="closeModal()">Закрыть</button><button class="choice-btn" style="text-align:center; color:#ef476f; border-color:#ef476f;" onclick="resetAll()">🗑️ Сбросить весь прогресс</button>';
  document.getElementById('modal').style.display = 'flex';
}
function resetAll() { localStorage.removeItem('bossPathRuStoreV19'); location.reload(); }

function buyFriend(id) {
  const fr = FRIENDS.find(x => x.id === id);
  if (fr && !(state.friendsOwned || {})[id] && state.money >= fr.cost) {
    state.money -= fr.cost; state.friendsOwned[id] = true;
    spawnConfetti(); playTone(800, 'triangle', 0.15); showToast('🤝 Новый партнер: ' + fr.name);
    updateUI(); renderLists(); saveGame();
  }
}

function claimQuest(id) {
  const q = QUESTS.find(x => x.id === id);
  if (q && (state[q.key] || 0) >= q.target && !(state.claimedQuests || {})[id]) {
    state.claimedQuests[id] = true;
    const rew = q.reward * getGlobalMult();
    state.money += rew; state.totalEarned += rew; addXp(35); spawnConfetti();
    document.getElementById('modal-title').innerText = '📋 Квест выполнен!';
    document.getElementById('modal-text').innerText = 'Награда ' + formatNum(rew) + ' ₽! Удвоить за рекламу?';
    document.getElementById('modal-choices').innerHTML = '<button class="buy-btn" style="width:100%; margin-bottom:8px; background:#fcbf49;" onclick="doubleOffline(' + rew + ')">🎬 Удвоить (+' + formatNum(rew) + ' ₽)</button><button class="choice-btn" style="text-align:center;" onclick="closeModal()">Забрать</button>';
    document.getElementById('modal').style.display = 'flex'; updateUI(); renderLists(); saveGame();
  }
}

function buySkill(id) {
  const sk = SKILLS.find(x => x.id === id), lvl = state.skillLevels[id] || 0;
  const cost = Math.floor(sk.baseCost * Math.pow(1.8, lvl));
  if (sk && lvl < sk.maxLvl && state.money >= cost) {
    state.money -= cost; state.skillLevels[id] = lvl + 1;
    playTone(700, 'triangle', 0.12); addXp(30); showToast('🧠 Навык улучшен: ' + sk.name);
    updateUI(); renderLists(); saveGame();
  }
}

function doPrestige() {
  const gain = Math.floor(state.money / 1000000);
  if (gain < 1) return;
  state.crowns = (state.crowns || 0) + gain;
  state.money = 0; state.baseClick = 10; state.baseSec = 0; state.health = 100; state.mood = 100;
  state.jobId = 0; state.houseId = 0; state.carId = 0; state.bizLevels = {}; state.stocksOwned = {};
  spawnConfetti(); playTone(880, 'triangle', 0.3);
  showToast('👑 Перерождение! Доход навсегда x' + getGlobalMult().toFixed(2));
  updateUI(); renderLists(); saveGame();
}

function playSafe(bet) {
  if (state.money < bet) return;
  state.money -= bet;
  if (Math.random() < 0.65) {
    const win = bet * 2; state.money += win; state.totalEarned += bet;
    spawnConfetti(); playTone(784, 'triangle', 0.15); showToast('🔐 Взлом успешен! +' + formatNum(win) + ' ₽');
  } else { playTone(200, 'sawtooth', 0.15); showToast('💥 Сейф оказался пуст!'); }
  updateUI(); renderLists(); saveGame();
}
function buyStock(id) { const p = stockPrices[id].price; if (state.money >= p) { state.money -= p; state.stocksOwned[id] = (state.stocksOwned[id] || 0) + 1; state.qStock = (state.qStock || 0) + 1; playTone(600, 'sine', 0.06); updateUI(); renderLists(); saveGame(); } }
function sellStock(id) { if ((state.stocksOwned[id] || 0) > 0) { state.money += stockPrices[id].price; state.stocksOwned[id] -= 1; playTone(800, 'triangle', 0.08); updateUI(); renderLists(); saveGame(); } }
function claimAch(id) {
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (a && a.check(state) && !state.claimedAch[id]) {
    state.claimedAch[id] = true; state.money += a.reward; state.totalEarned += a.reward; addXp(25); spawnConfetti();
    document.getElementById('modal-title').innerText = '🏆 Достижение: ' + a.title;
    document.getElementById('modal-text').innerText = 'Награда ' + formatNum(a.reward) + ' ₽! Удвоить за рекламу?';
    document.getElementById('modal-choices').innerHTML = '<button class="buy-btn" style="width:100%; margin-bottom:8px; background:#fcbf49;" onclick="doubleOffline(' + a.reward + ')">🎬 Удвоить (+' + formatNum(a.reward) + ' ₽)</button><button class="choice-btn" style="text-align:center;" onclick="closeModal()">Забрать</button>';
    document.getElementById('modal').style.display = 'flex'; updateUI(); renderLists(); saveGame();
  }
}

function tapScreen(e) { if (e && e.target && e.target.closest('button')) return; work(e); }
function work(e) {
  if (state.health <= 0 || state.mood <= 0) { showToast('❤️ Пора поесть во вкладке Быт!'); return; }
  lastTapTime = Date.now(); comboCharge = Math.min(100, comboCharge + 14);
  const cMult = getComboMult(), critChance = 0.05 + (state.skillLevels.crit || 0) * 0.04, isCrit = Math.random() < critChance;
  const gain = state.baseClick * state.adBoost * getGlobalMult() * cMult * (isCrit ? 5 : 1);
  state.money += gain; state.totalEarned += gain; state.totalClicks += 1; state.qClicks = (state.qClicks || 0) + 1; addXp(10);
  playTone(isCrit ? 900 : 550 + comboCharge * 2, isCrit ? 'triangle' : 'sine', 0.07);
  const img = document.getElementById('char-img'); img.classList.remove('bounce'); void img.offsetWidth; img.classList.add('bounce');
  if (e && e.clientX) {
    const el = document.createElement('div'); el.className = 'float-num';
    el.innerText = (isCrit ? '🔥 x5! +' : '+') + formatNum(gain) + ' ₽';
    if (isCrit) el.style.color = '#fcbf49';
    el.style.left = (e.clientX - 40) + 'px'; el.style.top = (e.clientY - 30) + 'px';
    document.body.appendChild(el); setTimeout(() => el.remove(), 850);
  }
  if (state.totalClicks === 5) showSpeech('🤖 Отлично! Накопи 50 ₽ и устройся на первую работу в «Карьере»!');
  updateComboUI(); updateUI(); saveGame();
}

function updateComboUI() {
  const wrap = document.getElementById('combo-wrap'), bar = document.getElementById('combo-bar'), txt = document.getElementById('combo-text'), btn = document.getElementById('work-btn');
  if (comboCharge > 0) {
    wrap.classList.add('active'); bar.style.width = comboCharge + '%';
    const m = getComboMult(); txt.innerText = m > 1 ? '🔥 ДРАЙВ КОМБО x' + m : '⚡ РАЗГОН КОМБО...';
    if (m >= 2.5) btn.classList.add('fever'); else btn.classList.remove('fever');
  } else { wrap.classList.remove('active'); btn.classList.remove('fever'); }
}

function buyBiz(id) { const b = BUSINESSES.find(x => x.id === id), cost = getBizCost(b); if (b && state.money >= cost) { state.money -= cost; state.bizLevels[id] = (state.bizLevels[id] || 0) + 1; state.qBiz = (state.qBiz || 0) + 1; addXp(25); showToast('🏢 Бизнес улучшен!'); updateUI(); renderLists(); saveGame(); } }
function buyJob(id) { const j = JOBS.find(x => x.id === id); if (j && state.money >= j.cost && state.jobId + 1 === id) { state.money -= j.cost; state.jobId = id; state.baseClick += j.click; state.baseSec += j.sec; addXp(25); spawnConfetti(); showToast('💼 Новая работа: ' + j.name); updateUI(); renderLists(); saveGame(); } }
function buyFood(idx) { const f = FOODS[idx]; if (state.money >= f.cost && state.health < 100) { state.money -= f.cost; state.health = Math.min(100, state.health + f.hp); showToast('🍔 Здоровье +' + f.hp + '%'); updateUI(); renderLists(); saveGame(); } }
function buyRest(idx) { const r = RESTS[idx]; if (state.money >= r.cost && state.mood < 100) { state.money -= r.cost; state.mood = Math.min(100, state.mood + r.mood); showToast('🎮 Настрой +' + r.mood + '%'); updateUI(); renderLists(); saveGame(); } }
function buyHouse(id) { const h = HOUSES.find(x => x.id === id); if (h && state.money >= h.cost && state.houseId + 1 === id) { state.money -= h.cost; state.houseId = id; state.baseSec += h.sec; addXp(25); spawnConfetti(); showToast('🏠 Новоселье: ' + h.name); updateUI(); renderLists(); saveGame(); } }
function buyCar(id) { const c = CARS.find(x => x.id === id); if (c && state.money >= c.cost && state.carId + 1 === id) { state.money -= c.cost; state.carId = id; state.baseClick += c.click; addXp(25); spawnConfetti(); showToast('🚗 Новый транспорт: ' + c.name); updateUI(); renderLists(); saveGame(); } }

function openEventModal() {
  if (!currentEvent) return;
  document.getElementById('modal-title').innerText = currentEvent.title; document.getElementById('modal-text').innerText = currentEvent.text;
  document.getElementById('modal-choices').innerHTML = currentEvent.choices.map((ch, i) => '<button class="choice-btn" ' + (ch.reqMoney && state.money < ch.reqMoney ? 'disabled' : '') + ' onclick="resolveEvent(' + i + ')">' + ch.text + '</button>').join('');
  document.getElementById('modal').style.display = 'flex';
}
function resolveEvent(idx) {
  const ch = currentEvent.choices[idx], charMult = 1 + (state.skillLevels.charisma || 0) * 0.25;
  if (ch.reqMoney) state.money -= ch.reqMoney;
  const rewardMoney = ch.money > 0 ? ch.money * getGlobalMult() * charMult : ch.money;
  state.money = Math.max(0, state.money + rewardMoney); if (rewardMoney > 0) state.totalEarned += rewardMoney;
  state.health = Math.min(100, Math.max(0, state.health + ch.hp)); state.mood = Math.min(100, Math.max(0, state.mood + ch.mood));
  document.getElementById('modal-text').innerText = ch.res; document.getElementById('modal-choices').innerHTML = '<button class="buy-btn" style="width:100%" onclick="closeModal()">Отлично</button>';
  currentEvent = null; document.getElementById('event-banner').style.display = 'none'; updateUI(); saveGame();
}
function showOfflineModal(earned) {
  document.getElementById('modal-title').innerText = '💤 Пока вас не было';
  document.getElementById('modal-text').innerText = 'Ваш бизнес принес ' + formatNum(earned) + ' ₽! Удвоить награду за рекламу?';
  document.getElementById('modal-choices').innerHTML = '<button class="buy-btn" style="width:100%; margin-bottom:8px; background:#fcbf49;" onclick="doubleOffline(' + earned + ')">🎬 Удвоить (+' + formatNum(earned) + ' ₽)</button><button class="choice-btn" style="text-align:center;" onclick="closeModal()">Забрать обычную сумму</button>';
  document.getElementById('modal').style.display = 'flex';
}
function doubleOffline(earned) { state.money += earned; state.totalEarned += earned; closeModal(); showToast('🎬 Бонус x2 получен!'); updateUI(); saveGame(); }
function closeModal() { document.getElementById('modal').style.display = 'none'; }

function playFakeAd(onComplete) {
  document.getElementById('modal-title').innerText = '🎬 Рекламный блок Яндекс РСЯ';
  document.getElementById('modal-text').innerText = 'Загрузка и показ рекламного ролика (тест)...';
  document.getElementById('modal-choices').innerHTML = ''; document.getElementById('modal').style.display = 'flex';
  setTimeout(() => { closeModal(); onComplete(); }, 1500);
}
function watchAdBonus() { if (state.adBoost > 1) return; playFakeAd(() => { state.adBoost = 2; showToast('🔥 Бонус x2 на 30 сек!'); updateUI(); setTimeout(() => { state.adBoost = 1; updateUI(); }, 30000); }); }
function watchAdRestore() { playFakeAd(() => { state.health = 100; state.mood = 100; showToast('❤️ Здоровье и Настрой 100%!'); updateUI(); renderLists(); saveGame(); }); }

setInterval(() => { if (comboCharge > 0 && Date.now() - lastTapTime > 500) { comboCharge = Math.max(0, comboCharge - 18); updateComboUI(); } }, 200);
setInterval(() => { const sec = getTotalSec(); if (sec > 0) { const g = sec * state.adBoost * getGlobalMult(); state.money += g; state.totalEarned += g; saveGame(); } updateUI(); }, 1000);
setInterval(updateStocks, 5000);
setInterval(() => {
  const stam = state.skillLevels.stamina || 0, drop = Math.max(1, 2 - Math.floor(stam / 3));
  if (state.health > 0) state.health = Math.max(0, state.health - drop);
  if (state.mood > 0) state.mood = Math.max(0, state.mood - drop);
  updateUI(); saveGame();
}, 6000);
setInterval(() => { if (!currentEvent && document.getElementById('modal').style.display !== 'flex') { currentEvent = EVENTS[Math.floor(Math.random() * EVENTS.length)]; document.getElementById('event-banner').style.display = 'flex'; } }, 25000);

updateUI(); renderLists();
setTimeout(() => { const sp = document.getElementById('splash-screen'); if (sp) { sp.style.opacity = '0'; setTimeout(() => sp.remove(), 400); } }, 900);
