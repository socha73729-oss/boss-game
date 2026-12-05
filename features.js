function askAiAdvisor() {
  playTone(750, 'sine', 0.08);
  if (state.health < 40 || state.mood < 40) {
    showSpeech('🤖 Советник: Силы на исходе! Зайди во вкладку «Быт» и поешь, иначе работа встанет.');
    return;
  }
  const nextJob = JOBS.find(j => j.id === state.jobId + 1);
  if (nextJob && state.money >= nextJob.cost) {
    showSpeech('🤖 Советник: Хватает на должность «' + nextJob.name + '»! Покупай в «Карьере» прямо сейчас.');
    return;
  }
  const cheapStock = STOCKS.find(s => stockPrices[s.id].price <= s.basePrice * 0.75);
  if (cheapStock && state.money >= stockPrices[cheapStock.id].price) {
    showSpeech('🤖 Советник: Акции «' + cheapStock.name + '» сильно упали в цене! Выгодный момент купить на Бирже.');
    return;
  }
  if (state.money >= 1000000) {
    showSpeech('🤖 Советник: У тебя уже есть 1 млн ₽! Можешь сделать Перерождение на Бирже и получить Корону 👑.');
    return;
  }
  showSpeech('🤖 Советник: Тапай быстрее для Комбо x2.5 и лови пролетающие дроны 🛸 на экране!');
}

function openWheelModal() {
  if (Date.now() < (state.nextGiftTime || 0)) return;
  const labels = [
    { deg: 30, txt: '💰<br>Кэш' },
    { deg: 90, txt: '🔥<br>x2 Куш' },
    { deg: 150, txt: '⭐<br>+100 XP' },
    { deg: 210, txt: '💎<br>Клад' },
    { deg: 270, txt: '👑<br>Джекпот' },
    { deg: 330, txt: '❤️<br>100% Сил' }
  ];
  const labelsHtml = labels.map(l => '<div class="w-label" style="transform:rotate(' + l.deg + 'deg)">' + l.txt + '</div>').join('');
  document.getElementById('modal-title').innerText = '🎡 Колесо Удачи Босса';
  document.getElementById('modal-text').innerHTML = '<div class="wheel-stage"><div class="wheel-pointer">🔻</div><div class="wheel-disc" id="wheel-disc">' + labelsHtml + '<div class="wheel-center">👑</div></div></div><div id="wheel-res">Крути колесо и забери приз под стрелкой!</div>';
  document.getElementById('modal-choices').innerHTML = '<button class="buy-btn" style="width:100%;" id="spin-btn" onclick="spinWheel()">🔥 КРУТИТЬ БЕСПЛАТНО</button>';
  document.getElementById('modal').style.display = 'flex';
}

function spinWheel() {
  const btn = document.getElementById('spin-btn');
  if (btn) btn.disabled = true;
  state.nextGiftTime = Date.now() + 120000;
  wheelAngle += 1440 + Math.floor(Math.random() * 360);
  const disc = document.getElementById('wheel-disc');
  if (disc) disc.style.transform = 'rotate(' + wheelAngle + 'deg)';
  playTone(500, 'triangle', 0.2);

  setTimeout(() => {
    const norm = (360 - (wheelAngle % 360)) % 360;
    const basePrize = Math.max(300, (state.baseClick * 35 + getTotalSec() * 20) * getGlobalMult());
    let winMoney = basePrize, winText = '';

    if (norm < 60) winText = '💰 Кэш: +' + formatNum(winMoney) + ' ₽!';
    else if (norm < 120) { winMoney = basePrize * 2; winText = '🔥 Двойной куш: +' + formatNum(winMoney) + ' ₽!'; }
    else if (norm < 180) { winMoney = Math.floor(basePrize * 0.5); addXp(100); winText = '⭐ Опыт +100 XP и +' + formatNum(winMoney) + ' ₽!'; }
    else if (norm < 240) { winMoney = Math.floor(basePrize * 1.5); winText = '💎 Нашли клад: +' + formatNum(winMoney) + ' ₽!'; }
    else if (norm < 300) { winMoney = basePrize * 3; winText = '👑 ДЖЕКПОТ x3: +' + formatNum(winMoney) + ' ₽!'; }
    else { state.health = 100; state.mood = 100; winText = '❤️ Полные силы (100%) и +' + formatNum(winMoney) + ' ₽!'; }

    state.money += winMoney; state.totalEarned += winMoney;
    spawnConfetti(); playTone(880, 'triangle', 0.25); updateUI(); saveGame();
    document.getElementById('wheel-res').innerHTML = '🎉 ' + winText;
    document.getElementById('modal-choices').innerHTML = '<button class="buy-btn" style="width:100%; margin-bottom:8px; background:#fcbf49;" onclick="doubleOffline(' + winMoney + ')">🎬 Удвоить за рекламу (+' + formatNum(winMoney) + ' ₽)</button><button class="choice-btn" style="text-align:center;" onclick="closeModal()">Отлично</button>';
  }, 3300);
}

function openDailyModal() {
  let grid = '<div class="daily-grid">';
  for (let d = 1; d <= 7; d++) {
    const cls = d < state.dailyDay ? 'done' : (d === state.dailyDay ? 'today' : '');
    grid += '<div class="day-cell ' + cls + '">День ' + d + '<br>' + (d === 7 ? '👑 +1' : formatNum(d * 500) + ' ₽') + '</div>';
  }
  grid += '</div>';
  document.getElementById('modal-title').innerText = '📅 Ежедневный бонус';
  document.getElementById('modal-text').innerHTML = grid + 'Заходи каждый день, чтобы дойти до Короны Престижа!';
  document.getElementById('modal-choices').innerHTML = state.dailyClaimed
    ? '<button class="choice-btn" style="text-align:center;" onclick="closeModal()">Сегодня уже получено</button>'
    : '<button class="buy-btn" style="width:100%;" onclick="claimDaily()">🎁 Забрать награду Дня ' + state.dailyDay + '</button>';
  document.getElementById('modal').style.display = 'flex';
}

function claimDaily() {
  if (state.dailyClaimed) return;
  state.dailyClaimed = true;
  if (state.dailyDay === 7) { state.crowns = (state.crowns || 0) + 1; showToast('👑 Получена Корона Престижа!'); }
  else { const r = state.dailyDay * 500 * getGlobalMult(); state.money += r; state.totalEarned += r; showToast('🎁 Получено +' + formatNum(r) + ' ₽!'); }
  state.dailyDay = state.dailyDay >= 7 ? 1 : state.dailyDay + 1;
  spawnConfetti(); closeModal(); updateUI(); saveGame();
}

// Запуск живых искр на фоне и летающего кэш-дрона
(function initAmbientLife() {
  const box = document.getElementById('ambient-particles');
  if (box) {
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('div');
      s.className = 'spark';
      s.style.left = (Math.random() * 94 + 3) + '%';
      s.style.animationDelay = (Math.random() * 5) + 's';
      s.style.animationDuration = (4 + Math.random() * 3) + 's';
      box.appendChild(s);
    }
  }
  setInterval(() => {
    const drone = document.getElementById('flying-bonus');
    if (drone && !drone.classList.contains('fly')) {
      drone.style.top = (25 + Math.random() * 30) + '%';
      drone.classList.add('fly');
      setTimeout(() => drone.classList.remove('fly'), 7100);
    }
  }, 22000);
})();

function catchFlyingBonus(e) {
  if (e) e.stopPropagation();
  const drone = document.getElementById('flying-bonus');
  if (drone) drone.classList.remove('fly');
  const bonus = Math.max(150, (state.baseClick * 15 + getTotalSec() * 8) * getGlobalMult());
  state.money += bonus; state.totalEarned += bonus; addXp(30);
  spawnConfetti(); playTone(920, 'triangle', 0.18);
  showToast('🛸 Дрон пойман! +' + formatNum(bonus) + ' ₽');
  updateUI(); saveGame();
}
