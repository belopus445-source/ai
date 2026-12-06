// Игровая площадка: чат демо-модели с retrieval по загруженному датапаку,
// вычислением арифметики, кодом из встроенного банка и командами роботу. Без Python.
window.Playground = (() => {
  const STOP = new Set(['который', 'которая', 'которое', 'можно', 'нужно', 'этого', 'этом', 'будет', 'какой', 'какая', 'какие', 'также', 'очень', 'просто', 'между', 'через', 'после', 'перед', 'если', 'когда', 'пожалуйста', 'сделай', 'напиши', 'объясни', 'расскажи', 'тебя', 'тебе', 'тобой', 'этом']);
  const tok = s => (String(s).toLowerCase().match(/[a-zа-яё][a-zа-яё0-9]{3,}/g) || []).filter(t => !STOP.has(t));

  // простейший retrieval: пересечение значимых токенов запроса и инструкций датапака
  function searchRows(rows, q) {
    if (!rows || !rows.length) return null;
    const qt = tok(q); if (!qt.length) return null;
    const qset = new Set(qt);
    let best = null, bestScore = 0;
    for (const r of rows) {
      const hay = tok((r.instruction || '') + ' ' + (r.question || ''));
      let s = 0;
      for (const t of hay) if (qset.has(t)) s++;
      if (s > bestScore) { bestScore = s; best = r; }
      if (bestScore >= 6) break;
    }
    return bestScore >= 2 ? { row: best, score: bestScore } : null;
  }

  // безопасная арифметика: только цифры и операторы после строгой проверки
  function calc(q) {
    const norm = String(q).replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.');
    const m = norm.match(/-?\d+(?:\.\d+)?(?:\s*[-+*/^]\s*-?\d+(?:\.\d+)?)+/);
    if (!m) return null;
    const expr = m[0].replace(/\s+/g, '').replace(/\^/g, '**');
    if (!/^[-+*/().\d]*$/.test(expr.replace(/\*\*/g, ''))) return null;
    try {
      const v = Function('"use strict";return (' + expr + ')')();
      return typeof v === 'number' && isFinite(v) ? +v.toFixed(6) : null;
    } catch { return null; }
  }

  const SMALLTALK = [
    [/^(приветик|привет|здравствуйте|здравствуй|здрасьте|здрав|дарова|даров|хай|hey|hello|hi|ку|салам|добрый|доброе|доброй)(?![а-яёa-z0-9])/i,
      'Привет! 👋 Я демо-модель NEUROFORGE. Отвечаю по загруженному датапаку (раздел «Датапаки» → источник): спроси про то, что в нём есть, или кинь пример вроде «128*45+7» — посчитаю.',
      'Дарова! 😎 Я местная демо-модель: умею считать примеры, отвечать по загруженному датапаку и слать команды роботу. Пробуй.'],
    [/как (дела|ты|жизнь|настроение)/i,
      'Отлично: loss падает, accuracy растёт, робот доезжает до цели в 82% эпизодов 😄 Чем помочь?'],
    [/кто ты|что ты такое|что ты умеешь|ты кто/i,
      'Я — демо-модель лаборатории NEUROFORGE: отвечаю retrieval-поиском по загруженному датапаку, считаю арифметику, держу банк JS-реализаций и команды роботу. «Настоящей» я становлюсь после файн-тюна на скачанном паке — конфиг уезжает вместе с датапаком.'],
    [/спасибо|благодар/i, 'Всегда пожалуйста! Что дальше: датапак, робот или ещё вопрос?'],
    [/^пока|до свидан|прощай/i, 'До связи! Не забудь сохранить чекпоинт 💾']
  ];

  const ROBOT_WORDS = { 'вперед': 'forward', 'вперёд': 'forward', 'forward': 'forward', 'назад': 'back', 'back': 'back', 'влево': 'left', 'left': 'left', 'вправо': 'right', 'right': 'right', 'стой': 'stop', 'стоп': 'stop', 'stop': 'stop' };

  function robotCmd(text) {
    const low = text.toLowerCase();
    const dirs = Object.keys(ROBOT_WORDS).filter(w => low.includes(w)).map(w => ROBOT_WORDS[w]);
    const speedRaw = (low.match(/(\d+(?:[.,]\d+)?)/) || [])[1];
    const speed = speedRaw ? Math.min(1, Math.max(0.1, +speedRaw.replace(',', '.'))) : 0.6;
    if (!dirs.length) return null;
    const cmd = { move: dirs[0] === 'stop' ? 'stop' : dirs[0], turn: dirs.includes('left') ? -0.5 : dirs.includes('right') ? 0.5 : 0, speed };
    return cmd;
  }

  const CODE_SYN = { 'кэш': 'LRU', 'кеш': 'LRU', 'lru': 'LRU', 'вытесн': 'LRU', 'дебонс': 'debounce', 'debounce': 'debounce', 'задерж': 'debounce', 'тротт': 'throttle', 'throttle': 'throttle', 'бинарн': 'binarySearch', 'поиск': 'binarySearch', 'фибонач': 'fib', 'фиб': 'fib', 'скоб': 'isBalanced', 'баланс': 'isBalanced', 'групп': 'groupBy', 'группиров': 'groupBy', 'клон': 'deepClone', 'копир': 'deepClone', 'событ': 'EventEmitter', 'эмиттер': 'EventEmitter', 'пул': 'pool', 'параллельн': 'pool', 'очеред': 'pool', 'retry': 'retryWithBackoff', 'повтор': 'retryWithBackoff', 'бэкофф': 'retryWithBackoff', 'chunk': 'chunk', 'кускус': 'chunk', 'куск': 'chunk', 'разби': 'chunk' };
  function codeReply(text) {
    const CODE = (window.DatasetGen && window.DatasetGen.CODE) || [];
    const low = text.toLowerCase();
    let best = null, bs = 0;
    for (const [key, marker] of Object.entries(CODE_SYN)) if (low.includes(key)) { const c = CODE.find(x => x[0].toLowerCase().includes(marker.toLowerCase())); if (c) { best = c; bs = 9; } }
    if (!best) {
      const qt = new Set(tok(text));
      for (const c of CODE) {
        const hay = tok(c[0] + ' ' + c[1]);
        let s = 0; for (const t of hay) if (qt.has(t)) s++;
        if (s > bs) { bs = s; best = c; }
      }
    }
    const c = best || CODE[0];
    const note = bs >= 1 ? 'Держи реализацию из встроенного банка:' : 'Точного совпадения в банке нет, вот ближайший пример:';
    return note + '\n```js\n' + c[2] + '\n```\nСложность: ' + c[3] + '.';
  }

  function creativeReply(text) {
    return '🎨 Три захода на «' + text + '»:\n1) Неожиданный ракурс: начать с конца и распутывать к началу.\n2) Живой образ: добавить героя-наблюдателя, который всё это комментирует.\n3) Игра: превратить в челлендж с правилами и таймером.\nРазвить какой-то из них?';
  }

  function retrievedReply(hit) {
    const r = hit.row;
    if (r.question && r.answer) return 'Рассуждаю по задаче из пака:\n' + (r.thought || '') + '\nОтвет: ' + r.answer;
    if (r.messages) return r.messages.filter(m => m.role === 'assistant').map(m => m.content).join('\n').slice(0, 700);
    if (r.text) return 'Из корпуса: «' + r.text.slice(0, 420) + '…»';
    if (r.output) return r.output.slice(0, 700);
    return JSON.stringify(r).slice(0, 400);
  }

  function botReply(text, mode, caps, kb) {
    if (mode === 'code') return codeReply(text);
    if (mode === 'robot') {
      const cmd = robotCmd(text);
      return cmd
        ? '🤖 Принято. Команда для симуляции: ' + JSON.stringify(cmd) + ' — робот выполнит её в разделе «3D Робот» (кнопка ручного режима примет те же поля).'
        : '🤖 Не разобрал направление. Скажи например: «вперёд 0.8», «влево», «стой».';
    }
    if (mode === 'creative') return creativeReply(text);
    const v = calc(text);
    if (v !== null) return 'Считаю: ' + text.match(/-?\d+(?:[.,]\d+)?(?:\s*[-+*/^]\s*-?\d+(?:[.,]\d+)?)+/)[0].replace(/\s+/g, ' ') + ' = ' + v + '. Порядок действий стандартный: скобки → степени → умножение/деление → сложение/вычитание.';
    for (const [re, a, b] of SMALLTALK) if (re.test(text.trim())) return (b && text.length < 24 && Math.random() < .5) ? b : a;
    const hit = searchRows(kb, text);
    if (hit) return retrievedReply(hit);
    if (kb && kb.length) {
      const tops = kb.slice(0, 3).map(r => '«' + String(r.instruction || r.question || '').slice(0, 64) + '…»').join('\n');
      return 'Впрямую такого в загруженном паке не нашлось. Ближайшие темы пака:\n' + tops + '\nСпроси про одну из них или переформулируй — поиск идёт по значимым словам.';
    }
    return 'Пока отвечаю только встроенными банками: загрузи датапак в разделе «Датапаки» (например, реальный ru_turbo_alpaca или Alpaca 52k) — и я начну отвечать по нему поиском. А ещё я считаю примеры вроде «12*34-5».';
  }

  const IDEAS = ['Сделать робота-доставщика с солнечными панелями', 'Игра, где герой учится ходить как малыш', 'Чат-бот, который придумывает сказки по фото', 'Симулятор города с живыми NPC', 'Рука-манипулятор, которая собирает конструктор'];
  return { botReply, IDEAS, searchRows, calc };
})();
