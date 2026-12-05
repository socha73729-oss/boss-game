function updateUI() {
  const totalSec = getTotalSec();
  const mult = getGlobalMult();
  document.getElementById('money').innerText = formatNum(state.money);
  document.getElementById('income').innerText = formatNum(totalSec * state.adBoost * mult);
  document.getElementById('click-val').innerText = formatNum(state.baseClick * state.adBoost * mult);
  document.getElementById('sound-btn').innerText = state.soundOn ? '🔊' : '🔇';
  if (document.getElementById('prestige-mult')) document.getElementById('prestige-mult').innerText = mult.toFixed(2);

  document.getElementById('lvl').innerText = state.lvl;
  document.getElementById('xp').innerText = state.xp;
  document.getElementById('xp-max').innerText = getXpMax();
  document.getElementById('xp-bar').style.width = Math.min(100, (state.xp / getXpMax()) * 100) + '%';

  document.getElementById('health').innerText = state.health;
  document.getElementById('health-bar').style.width = state.health + '%';
  document.getElementById('mood').innerText = state.mood;
  document.getElementById('mood-bar').style.width = state.mood + '%';
  document.getElementById('work-btn').disabled = (state.health <= 0 || state.mood <= 0);

  const giftBtn = document.getElementById('gift-btn');
  const waitSec = Math.ceil(((state.nextGiftTime || 0) - Date.now()) / 1000);
  if (waitSec > 0) { giftBtn.disabled = true; giftBtn.innerText = '🎡 ' + waitSec + 'с'; }
  else { giftBtn.disabled = false; giftBtn.innerText = '🎡 Колесо'; }

  const job = JOBS.find(j => j.id === state.jobId);
  const house = HOUSES.find(h => h.id === state.houseId);
  const car = CARS.find(c => c.id === state.carId);

  document.getElementById('tag-job').innerText = '💼 ' + (job ? job.name : 'Безработный');
  document.getElementById('tag-house').innerText = '🏠 ' + (house ? house.name : 'Коробка');
  document.getElementById('tag-car').innerText = '🚗 ' + (car ? car.name : 'Пешком');

  const imgEl = document.getElementById('char-img');
  const glowEl = document.getElementById('ambient-glow');
  if (state.houseId >= 5) {
    document.getElementById('status-text').innerText = '👑 Олигарх'; imgEl.src = 'char4.jpg';
    glowEl.style.background = 'radial-gradient(circle at 50% 35%, rgba(255,209,102,0.3), transparent 70%)';
  } else if (state.houseId >= 3) {
    document.getElementById('status-text').innerText = '💎 Миллионер'; imgEl.src = 'char3.jpg';
    glowEl.style.background = 'radial-gradient(circle at 50% 35%, rgba(131,56,236,0.25), transparent 70%)';
  } else if (state.jobId >= 2) {
    document.getElementById('status-text').innerText = '🔨 Работяга'; imgEl.src = 'char2.jpg';
  } else {
    document.getElementById('status-text').innerText = '🌱 Новичок'; imgEl.src = 'char1.jpg';
  }
}
function renderLists() {
  document.getElementById('friends-list').innerHTML = FRIENDS.map(fr => {
    const owned = (state.friendsOwned || {})[fr.id];
    return `<div class="card"><div class="card-info"><div class="card-title">${fr.name}</div><div class="card-desc">${fr.desc}</div></div><button class="buy-btn ${owned ? 'owned' : ''}" ${owned || state.money < fr.cost ? 'disabled' : ''} onclick="buyFriend(${fr.id})">${owned ? 'В команде' : formatNum(fr.cost) + ' ₽'}</button></div>`;
  }).join('');

  document.getElementById('skills-list').innerHTML = SKILLS.map(sk => {
    const lvl = state.skillLevels[sk.id] || 0, isMax = lvl >= sk.maxLvl;
    const cost = Math.floor(sk.baseCost * Math.pow(1.8, lvl));
    return `<div class="card"><div class="card-info"><div class="card-title">${sk.name} (${lvl}/${sk.maxLvl})</div><div class="card-desc need">${sk.desc}</div></div><button class="buy-btn ${isMax ? 'owned' : ''}" ${isMax || state.money < cost ? 'disabled' : ''} onclick="buySkill('${sk.id}')">${isMax ? 'Макс.' : formatNum(cost) + ' ₽'}</button></div>`;
  }).join('');

  document.getElementById('jobs-list').innerHTML = JOBS.map(j => {
    const isOwned = state.jobId >= j.id, isNext = state.jobId + 1 === j.id;
    return `<div class="card"><div class="card-info"><div class="card-title">${j.name}</div><div class="card-desc">+${formatNum(j.click)} ₽/клик | +${formatNum(j.sec)} ₽/сек</div></div><button class="buy-btn ${isOwned ? 'owned' : ''}" ${!isNext || state.money < j.cost ? 'disabled' : ''} onclick="buyJob(${j.id})">${isOwned ? 'Работаю' : formatNum(j.cost) + ' ₽'}</button></div>`;
  }).join('');

  const adRestoreCard = `<div class="card" style="border-color:#fcbf49;"><div class="card-info"><div class="card-title">🎬 Рекламная пауза (РСЯ)</div><div class="card-desc" style="color:#fcbf49;">Восстановить 100% Здоровья и Настроя</div></div><button class="buy-btn" style="background:#fcbf49;" onclick="watchAdRestore()">Бесплатно</button></div>`;
  document.getElementById('food-list').innerHTML = adRestoreCard + FOODS.map((f, idx) => `<div class="card"><div class="card-info"><div class="card-title">${f.name}</div><div class="card-desc need">+${f.hp}% к здоровью</div></div><button class="buy-btn" ${state.money < f.cost || state.health >= 100 ? 'disabled' : ''} onclick="buyFood(${idx})">${formatNum(f.cost)} ₽</button></div>`).join('');
  document.getElementById('rest-list').innerHTML = RESTS.map((r, idx) => `<div class="card"><div class="card-info"><div class="card-title">${r.name}</div><div class="card-desc need">+${r.mood}% к настроению</div></div><button class="buy-btn" ${state.money < r.cost || state.mood >= 100 ? 'disabled' : ''} onclick="buyRest(${idx})">${formatNum(r.cost)} ₽</button></div>`).join('');

  const bizHtml = `<div class="section-title">🏢 Свой Бизнес</div>` + BUSINESSES.map(b => {
    const lvl = state.bizLevels[b.id] || 0, cost = getBizCost(b);
    return `<div class="card"><div class="card-info"><div class="card-title">${b.name} (Ур. ${lvl})</div><div class="card-desc">+${formatNum(b.sec)} ₽/сек за уровень</div></div><button class="buy-btn" ${state.money < cost ? 'disabled' : ''} onclick="buyBiz(${b.id})">${formatNum(cost)} ₽</button></div>`;
  }).join('');
  const houseHtml = `<div class="section-title">🏠 Недвижимость</div>` + HOUSES.map(h => {
    const isOwned = state.houseId >= h.id, isNext = state.houseId + 1 === h.id;
    return `<div class="card"><div class="card-info"><div class="card-title">${h.name}</div><div class="card-desc">+${formatNum(h.sec)} ₽/сек пассивно</div></div><button class="buy-btn ${isOwned ? 'owned' : ''}" ${!isNext || state.money < h.cost ? 'disabled' : ''} onclick="buyHouse(${h.id})">${isOwned ? 'Куплено' : formatNum(h.cost) + ' ₽'}</button></div>`;
  }).join('');
  document.getElementById('house-list').innerHTML = bizHtml + houseHtml;

  document.getElementById('car-list').innerHTML = CARS.map(c => {
    const isOwned = state.carId >= c.id, isNext = state.carId + 1 === c.id;
    return `<div class="card"><div class="card-info"><div class="card-title">${c.name}</div><div class="card-desc">+${formatNum(c.click)} ₽ за клик</div></div><button class="buy-btn ${isOwned ? 'owned' : ''}" ${!isNext || state.money < c.cost ? 'disabled' : ''} onclick="buyCar(${c.id})">${isOwned ? 'В гараже' : formatNum(c.cost) + ' ₽'}</button></div>`;
  }).join('');

  const gainCrowns = Math.floor(state.money / 1000000);
  document.getElementById('prestige-box').innerHTML = `<div class="card" style="border-color:#8338ec;"><div class="card-info"><div class="card-title">Короны: ${state.crowns || 0} 👑</div><div class="card-desc need">Сбросить прогресс за +${gainCrowns} 👑 (от 1 млн ₽)</div></div><button class="buy-btn" style="background:#8338ec; color:#fff;" ${gainCrowns < 1 ? 'disabled' : ''} onclick="doPrestige()">Переродиться</button></div>`;

  document.getElementById('quests-list').innerHTML = QUESTS.map(q => {
    const cur = Math.min(q.target, state[q.key] || 0);
    const done = cur >= q.target, claimed = (state.claimedQuests || {})[q.id];
    return `<div class="card"><div class="card-info"><div class="card-title">${q.title} (${cur}/${q.target})</div><div class="card-desc need">${q.desc} (+${formatNum(q.reward)} ₽)</div></div><button class="buy-btn ${claimed ? 'owned' : ''}" ${!done || claimed ? 'disabled' : ''} onclick="claimQuest('${q.id}')">${claimed ? 'Готово' : 'Забрать'}</button></div>`;
  }).join('');

  const bet = Math.max(100, Math.floor(state.money * 0.1));
  document.getElementById('safe-box').innerHTML = `<div class="card"><div class="card-info"><div class="card-title">Взломать ячейку (${formatNum(bet)} ₽)</div><div class="card-desc need">Шанс 2 из 3 удвоить ставку!</div></div><div class="stock-actions"><button class="stock-btn btn-buy-s" ${state.money < bet ? 'disabled' : ''} onclick="playSafe(${bet})">🔐 1</button><button class="stock-btn btn-buy-s" ${state.money < bet ? 'disabled' : ''} onclick="playSafe(${bet})">🔐 2</button><button class="stock-btn btn-buy-s" ${state.money < bet ? 'disabled' : ''} onclick="playSafe(${bet})">🔐 3</button></div></div>`;

  document.getElementById('stocks-list').innerHTML = STOCKS.map(s => {
    const sp = stockPrices[s.id], owned = state.stocksOwned[s.id] || 0;
    const diffClass = sp.diff >= 0 ? 'price-up' : 'price-down';
    const diffSign = sp.diff >= 0 ? '▲ +' : '▼ ';
    return `<div class="card"><div class="card-info"><div class="card-title">${s.name} (У вас: ${owned})</div><div class="card-desc need">Цена: <b>${formatNum(sp.price)} ₽</b> <span class="${diffClass}">${diffSign}${sp.diff}</span></div></div><div class="stock-actions"><button class="stock-btn btn-buy-s" ${state.money < sp.price ? 'disabled' : ''} onclick="buyStock('${s.id}')">Купить</button><button class="stock-btn btn-sell-s" ${owned <= 0 ? 'disabled' : ''} onclick="sellStock('${s.id}')">Продать</button></div></div>`;
  }).join('');

  document.getElementById('ach-list').innerHTML = ACHIEVEMENTS.map(a => {
    const done = a.check(state), claimed = state.claimedAch[a.id];
    return `<div class="card"><div class="card-info"><div class="card-title">${a.title}</div><div class="card-desc need">${a.desc} (Приз: ${formatNum(a.reward)} ₽)</div></div><button class="buy-btn ${claimed ? 'owned' : ''}" ${!done || claimed ? 'disabled' : ''} onclick="claimAch('${a.id}')">${claimed ? 'Получено' : 'Забрать'}</button></div>`;
  }).join('');
}
