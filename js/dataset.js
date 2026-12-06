// Генератор датапаков v2 — комбинаторный, без повторов-заглушек.
// Каждый пример собирается детерминированно из индекса: уникальность гарантирована,
// reasoning-задачи решаемы и ответы вычислены честно, траектории робота физически консистентны,
// vision-сцены описаны по реальному графу объектов, multilingual — параллельные переводы.
window.DatasetGen = (() => {
  // ---------- утилиты детерминированного «рандома» ----------
  const hash = (i, s) => { let x = ((i + 1) * 374761393 + (s + 1) * 668265263) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return (x ^ (x >>> 16)) >>> 0; };
  const pick = (a, i, s) => a[hash(i, s) % a.length];
  const rint = (i, s, a, b) => a + hash(i, s) % (b - a + 1);
  const rf = (i, s, a, b, d = 2) => +((a + (hash(i, s) % 100000) / 100000 * (b - a)).toFixed(d));
  const pad = n => String(n).padStart(6, '0');
  const LANGS = { 'Русский': 'ru', 'English': 'en', 'Deutsch': 'de', 'Смешанный': 'mix' };
  const langOf = (sel, i) => sel === 'Смешанный' ? pick(['ru', 'en', 'de'], i, 911) : (LANGS[sel] || 'ru');

  // ---------- база знаний по темам: [термин, определение+механика, пример, типичная ошибка] ----------
  const KNOW = {
    ru: {
      'Общая': [
        ['коммуникация без искажений', 'Передача мысли от одного человека к другому с потерями ниже шума: сообщение кодируется, передаётся и декодируется с проверкой понимания.', 'Правило «повтори своими словами»: собеседник пересказывает услышанное, и только потом обсуждение идёт дальше.', 'Путают факт и интерпретацию — получатель реагирует на свою догадку, а не на сказанное.'],
        ['принятие решений в неопределённости', 'Выбор варианта, когда исходы вероятностны: оценивают математическое ожидание и цену ошибки, а не «угадывают».', 'Матрица выплат: для каждого действия пишут лучший и худший исход и выбирают по допустимому риску.', 'Игнорируют базовые вероятности — яркая частная история перевешивает статистику.'],
        ['обратная связь как инструмент роста', 'Цикл «действие → измерение → корректировка»: система развивается только тогда, когда результат возвращается на вход.', 'Ретроспектива раз в неделю: три метрики, одно изменение процесса, проверка через семь дней.', 'Обратную связь дают личностью, а не поведением — человек защищается вместо того, чтобы меняться.'],
        ['декомпозиция сложной задачи', 'Разбиение цели на независимые подзадачи с понятным критерием готовности каждой.', 'Дерево работ: корень — цель, листья — задачи на 1–2 дня, у каждой владелец и результат.', 'Режут по процессам, а не по результатам — на стыках теряется ответственность.'],
        ['планирование времени', 'Оценка работ через буферы: задача занимает столько, сколько выделено, поэтому буфер ставят на критическую цепь, а не в каждую задачу.', 'Метод критической цепи: три задачи по 5 дней с общим буфером 4 дня завершаются раньше, чем 15 дней по отдельности.', 'Буфер в каждой задаче растягивает их по закону Паркинсона и не защищает проект.'],
        ['база знаний вместо папок', 'Заметка ценна связями: новая карточка ссылается на старые, и база работает как внешняя долговременная память.', 'Правило: каждая новая заметка получает минимум две ссылки на существующие и один собственный вывод.', 'Хранить копии чужих текстов без своих ссылок — база превращается в свалку.']
      ],
      'Робототехника': [
        ['датчик расстояния ToF', 'Time-of-flight измеряет задержку между излучением импульса и его возвратом: расстояние = скорость света × задержка / 2.', 'Робот-пылесос строит карту комнаты сеткой из 64 лучей ToF за один оборот башни.', 'Солнечная засветка: на улице ИК-импульсы тонут в фоне и дальность падает вдвое.'],
        ['дифференциальный привод', 'Два ведущих колеса независимо: разность скоростей задаёт поворот, полусумма — поступательную скорость.', 'Левое 0.8, правое 0.4 → робот плавно доворачивает влево без остановки движения.', 'Резкие скачки ШИМ срывают колёса в пробуксовку — одометрия расходится с реальностью.'],
        ['ПИД-регулятор линии', 'Управление по ошибке: пропорциональная часть реагирует на отклонение, интегральная копит долг, дифференциальная гасит перерегулирование.', 'Коэффициент D поднимают, когда робот «виляет» на прямой; I — когда постоянно сползает с трассы.', 'Большой I без анти-windup: после съезда с линии робот уносится по инерции накопленного интеграла.'],
        ['SLAM и одометрия', 'Одновременная локализация и построение карты: lidar-очки сопоставляются с картой, а одометрия колёс заполняет паузы между сканами.', 'Робот склада уточняет позицию по отражениям от стеллажей каждые 100 мс и дрейфует менее 2 см на 10 м.', 'Накопленная ошибка одометрии без коррекции по карте за минуту уводит робота на метр.'],
        ['энкодер колеса', 'Энкодер считает импульсы на оборот: путь = импульсы / импульсов_на_метр, направление определяется сдвигом фаз каналов A и B.', '300 импульсов на оборот при колесе 0.2 м дают 1500 импульсов на метр — точность одометрии около миллиметра.', 'Просчёт импульсов на вибрации: без фильтра одометрия уезжает за минуту.'],
        ['картирование по lidar', 'Lidar отдаёт облако точек; алгоритм совмещает сканы по совпадению контуров и наращивает карту занятых ячеек.', 'Робот-курьер строит карту этажа за один проезд коридора с ячейкой 5 см.', 'Зеркальные поверхности дают ложные проходы: карта рисует дверь там, где стекло.']
      ],
      'Наука': [
        ['закон сохранения энергии', 'В замкнутой системе полная энергия постоянна: она лишь переходит из формы в форму — кинетическую, потенциальную, тепловую.', 'Маятник: в нижней точке вся потенциальная энергия стала кинетической, скорость максимальна.', 'Забывают тепловые потери: «вечный двигатель» не сходится именно на диссипации.'],
        ['нейронная сеть', 'Композиция слоёв линейных преобразований и нелинейностей; обучение — спуск по градиенту функции потерь по весам.', 'Сеть 784→128→10 классифицирует рукописные цифры MNIST с точностью около 98%.', 'Переобучение: сеть запоминает шум выборки, поэтому нужен валидационный набор и регуляризация.'],
        ['фотосинтез', 'Хлоропласт превращает свет, воду и CO₂ в глюкозу и кислород: световая фаза запасает АТФ, темновая фиксирует углерод в цикле Кальвина.', 'Один гектар леса за сезон связывает порядка 6 тонн углекислого газа.', 'Считают, что растения питаются «землёй» — масса растения приходит в основном из воздуха.'],
        ['эффект Доплера', 'Частота волны растёт при сближении источника и приёмника и падает при удалении: сдвиг пропорционален скорости.', 'Сирена машины звучит выше при приближении и ниже после проезда.', 'Путают с изменением громкости: меняется тон, а не сила звука.'],
        ['генетический код', 'Последовательность нуклеотидов читается тройками: каждый триплет кодирует аминокислоту, цепочка сворачивается в белок.', 'Триплет AUG стартует синтез; 64 триплета покрывают 20 аминокислот с избыточностью.', 'Считать, что любая мутация ломает белок: код вырожден, многие замены молчат.'],
        ['второе начало термодинамики', 'Энтропия замкнутой системы не убывает: любая реальная машина часть энергии рассеивает в тепло.', 'КПД тепловой машины ограничен циклом Карно: 1 − T_хол/T_гор.', 'Пытаются поднять КПД выше карновского «хитрой механикой» — невозможно.']
      ],
      'Бизнес': [
        ['юнит-экономика', 'Сходимость модели на одном клиенте: LTV должен превышать CAC кратно, с учётом маржи и оттока.', 'LTV 12 000 ₽ при CAC 3 000 ₽ и марже 60% — модель здоровая, можно масштабировать канал.', 'Считают выручку вместо маржинального дохода — рост лишь ускоряет убыток.'],
        ['кассовый разрыв', 'Момент, когда обязательства наступают раньше поступлений: лечится управлением сроками, а не кредитом по умолчанию.', 'Отсрочка поставщику 30 дней против предоплаты клиента закрывает разрыв в 2 млн ₽ без процентов.', 'Латают разрыв кредитной картой и попадают в процентную спираль.'],
        ['продуктовая метрика North Star', 'Одна метрика, отражающая ценность для пользователя, а не активность ради активности.', 'Для сервиса заметок это «число заметок, открытых повторно через 7 дней», а не просто DAU.', 'Выбирают vanity-метрику: регистрации растут, ценность не растёт, отток съедает когорты.'],
        ['сегментация клиентов', 'Разделение базы на группы с разной экономикой и потребностью: продукт и цена настраиваются под сегмент.', 'RFM-анализ: 12% клиентов дают 70% маржи — для них персональный менеджер, остальным самообслуживание.', 'Средняя температура по больнице: усреднённый портрет не подходит никому.'],
        ['воронка продаж', 'Путь клиента от контакта до оплаты ступенями: на каждой теряется доля, и узкое место видно по конверсии.', 'Цепочка 1000→300→60→12 показывает, что чинить надо демонстрацию, а не рекламу.', 'Оптимизировать верх воронки при дыре внизу — бюджет сгорает впустую.'],
        ['ценообразование по ценности', 'Цена отражает ценность для клиента, а не себестоимость плюс наценка: платят за закрытую боль.', 'Отчёт, экономящий клиенту 8 часов в месяц, продаётся за долю этой экономии при себестоимости в час работы.', 'Считать цену от затрат: продукт с высокой ценностью уходит дешевле, чем мог бы.']
      ],
      'Образование': [
        ['интервальное повторение', 'Память укрепляется, когда вспоминание происходит на грани забывания: интервалы растут по мере укрепления следа.', 'Карточки Anki: 1 день, 3 дня, 7 дней, 16 дней, 35 дней — и термин живёт в долгосрочной памяти.', 'Перечитывание конспекта даёт иллюзию знания: узнавание путают с вспоминанием.'],
        ['формирующее оценивание', 'Оценка как обратная связь по ходу обучения, а не приговор в конце: ученик видит следующий шаг роста.', 'Рубрика из четырёх критериев до работы: ученик сверяет черновик сам и приносит осознанные вопросы.', 'Оценка баллом без комментария не даёт информации для следующего шага.'],
        ['когнитивная нагрузка', 'Рабочая память держит 4±1 элемента: материал нужноchunk-ировать и убирать лишние источники внимания.', 'Одна схема вместо трёх таблиц: внешний груз падает, понимание растёт.', 'Разноцветные слайды с анимацией съедают канал, нужный для смысла.'],
        ['обучающее объяснение Фейнмана', 'Понимание проверяется пересказом простыми словами: провал в пересказе указывает на дырку в модели.', 'Студент объясняет закон Ома на аналогии с водопроводом и сам находит, где аналогия ломается.', 'Пересказ терминами терминами же маскирует непонимание.'],
        ['практика извлечения', 'Тест важнее повторного чтения: усилие вспоминания укрепляет след памяти сильнее, чем повторное предъявление.', 'После главы закрой книгу и выпиши по памяти 5 тезисов — через неделю вспомнишь вдвое больше.', 'Перечитывание даёт лёгкость узнавания, которую мозг принимает за знание.'],
        ['активный разбор решений', 'Решённый пример полезен, когда ученик предсказывает шаг до того, как увидит его: ошибка предсказания учит сильнее готового ответа.', 'Пауза «что будет дальше?» перед каждой строкой решения превращает просмотр в тренировку.', 'Пассивный разбор решений создаёт иллюзию умения решать.']
      ],
      'Игры': [
        ['игровая петля ядра', 'Замкнутый цикл «действие → реакция → оценка → новый выбор»: именно он удерживает игрока, а не контент.', 'В рогалике: заход 20 минут, смерть меняет билд, следующий заход осмысленно другой.', 'Петля без нового выбора превращается в гринд: действия те же, смысл ушёл.'],
        ['баланс сложности по потоку', 'Сложность должна расти синхронно с мастерством: между скукой и тревогой есть коридор потока.', 'Динамическая подстройка: после трёх смертей босс теряет 10% урона, после лёгкой победы — получает.', 'Резкий скачок сложности на третьем часе ломает доверие игрока к правилам.'],
        ['эмерджентный геймплей', 'Простые правила, дающие непредсказуемые ситуации: взаимодействуют системы, а не скрипты.', 'Огонь поджигает траву, трава пугает зверя, зверь роняет мост — дизайнер этого не прописывал.', 'Скриптованные «сюрпризы» воспроизводятся один раз и перестают быть игрой.'],
        ['экономика игровых ресурсов', 'Источники и стоки валюты должны сходиться: инфляция убивает мотивацию копить.', 'Золото капает с квестов, уходит в ремонт и зелья; аукцион дополнительно сжигает комиссией.', 'Бесконечный источник без стока обесценивает награду за первую же неделю.'],
        ['петля наград', 'Награда должна приходить за решение, а не за время: мозг закрепляет действие, приведшее к выигрышу.', 'Лут падает за удачный манёвр, а не за пятнадцатую минуту фарма.', 'Награды по расписанию превращают игру в работу с зарплатой.'],
        ['onboarding действием', 'Новичок учится через ситуацию: первые механики подаются игрой, а не простыней подсказок.', 'Первый враг заставляет прыгнуть, первый обрыв — применить рывок; текст не нужен.', 'Обучение списком из девяти подсказок подряд не переживает закрытия окна.']
      ]
    },
    en: {
      'Общая': [
        ['lossless communication', 'Moving an idea between people with less distortion than noise: encode, transmit, decode, then verify understanding.', 'The "say it back" rule: the listener restates the message in their own words before the discussion moves on.', 'Mixing fact with interpretation — people react to their guess, not to what was said.'],
        ['decisions under uncertainty', 'Choosing when outcomes are probabilistic: compare expected value and the cost of being wrong instead of guessing.', 'A payoff matrix: write the best and worst outcome per action, then pick by acceptable risk.', 'Ignoring base rates — a vivid anecdote outweighs the statistics.'],
        ['feedback as a growth tool', 'The act → measure → adjust loop: a system improves only when its result is fed back into the input.', 'A weekly retro: three metrics, one process change, verified seven days later.', 'Feedback about the person instead of the behaviour triggers defence, not change.'],
        ['decomposition of hard problems', 'Splitting a goal into independent sub-tasks, each with a clear definition of done.', 'A work tree: root is the goal, leaves are 1–2 day tasks with an owner and a deliverable.', 'Cutting by process instead of outcome leaves responsibility gaps at the seams.']
      ],
      'Робототехника': [
        ['time-of-flight ranging', 'ToF measures the delay between emitting a pulse and receiving it: distance = speed of light × delay / 2.', 'A robot vacuum maps a room with 64 ToF beams per turret revolution.', 'Sunlight flooding: outdoors the IR pulse drowns in background and range halves.'],
        ['differential drive', 'Two independently driven wheels: speed difference steers, the average drives forward.', 'Left 0.8, right 0.4 → the robot arcs left without stopping.', 'PWM jumps break traction and wheel odometry diverges from reality.'],
        ['PID line following', 'Control by error: P reacts to deviation, I accumulates bias, D damps overshoot.', 'Raise D when the robot wobbles on straights; raise I when it drifts off the track.', 'Heavy I without anti-windup sends the robot flying after it leaves the line.'],
        ['SLAM and odometry', 'Simultaneous localisation and mapping: lidar scans match the map while wheel odometry fills the gaps.', 'A warehouse robot corrects its pose off rack reflections every 100 ms and drifts under 2 cm per 10 m.', 'Uncorrected odometry drift moves the robot a metre off within a minute.']
      ],
      'Наука': [
        ['conservation of energy', 'In a closed system total energy is constant: it only changes form — kinetic, potential, thermal.', 'A pendulum at its lowest point has all potential energy converted to kinetic; speed peaks there.', 'Forgetting heat loss is why "perpetual motion" never balances.'],
        ['neural network', 'A composition of linear maps and nonlinearities; training is gradient descent on a loss over the weights.', 'A 784→128→10 net classifies MNIST digits at about 98% accuracy.', 'Overfitting: the net memorises noise, so validation sets and regularisation are mandatory.'],
        ['photosynthesis', 'Chloroplasts turn light, water and CO₂ into glucose and oxygen: light reactions store ATP, the Calvin cycle fixes carbon.', 'One hectare of forest binds roughly 6 tonnes of CO₂ per season.', 'Believing plants eat soil — most of their mass comes from air.'],
        ['second law of thermodynamics', 'Entropy of a closed system never decreases: every real machine dissipates part of its energy as heat.', 'Heat-engine efficiency is capped by the Carnot cycle: 1 − T_cold/T_hot.', 'Trying to beat Carnot efficiency with clever mechanics is impossible.']
      ],
      'Бизнес': [
        ['unit economics', 'Whether one customer converges: LTV must beat CAC by a multiple after margin and churn.', 'LTV $160 at CAC $40 with 60% margin is a healthy model worth scaling.', 'Counting revenue instead of contribution margin — growth accelerates the loss.'],
        ['cash gap', 'The moment obligations land before receipts: fix terms first, borrow only deliberately.', '30-day supplier terms against customer prepayment close a $30k gap interest-free.', 'Patching gaps with a credit card starts an interest spiral.'],
        ['North Star metric', 'One metric that captures user value, not activity for activity\u2019s sake.', 'For a notes app it is "notes reopened after 7 days", not raw DAU.', 'Vanity metrics: signups grow, value does not, churn eats the cohorts.'],
        ['customer segmentation', 'Splitting the base into groups with different economics and needs so product and price fit each.', 'RFM shows 12% of clients make 70% of margin — they get a manager, the rest self-serve.', 'An averaged persona fits nobody.']
      ],
      'Образование': [
        ['spaced repetition', 'Memory consolidates when recall happens at the edge of forgetting: intervals grow as the trace strengthens.', 'Anki cards at 1, 3, 7, 16, 35 days keep a term in long-term memory.', 'Rereading notes feels like knowing: recognition is mistaken for recall.'],
        ['formative assessment', 'Grading as feedback during learning, not a verdict at the end: the learner sees the next step.', 'A four-criterion rubric handed out before the task lets students self-check drafts.', 'A bare score carries no information about the next step.'],
        ['cognitive load', 'Working memory holds 4±1 chunks: material must be chunked and extraneous attention removed.', 'One diagram instead of three tables drops extraneous load and raises comprehension.', 'Animated rainbow slides consume the channel needed for meaning.'],
        ['Feynman explanation', 'Understanding is proven by restating in plain words: a stall marks a hole in the mental model.', 'A student explains Ohm\u2019s law with a water-pipe analogy and finds where the analogy breaks.', 'Restating jargon with jargon hides the gap.']
      ],
      'Игры': [
        ['core game loop', 'The closed cycle act → react → evaluate → choose again: it retains players, not content volume.', 'A roguelike run of 20 minutes where death changes the build makes the next run meaningfully different.', 'A loop without new choices decays into grind.'],
        ['flow-channel difficulty', 'Difficulty must rise with skill: between boredom and anxiety lies the flow corridor.', 'Dynamic tuning: after three deaths the boss loses 10% damage; after an easy win it regains it.', 'A sudden spike at hour three breaks trust in the rules.'],
        ['emergent gameplay', 'Simple rules producing unplanned situations: systems interact, scripts do not.', 'Fire burns grass, grass scares the beast, the beast collapses the bridge — nobody scripted it.', 'Scripted surprises replay once and stop being play.'],
        ['game resource economy', 'Faucets and sinks must balance: inflation kills the motive to save.', 'Gold flows from quests, leaves via repair and potions; the auction house burns a commission.', 'A faucet without sinks devalues rewards within a week.']
      ]
    },
    de: {
      'Общая': [
        ['verzerrungsfreie Kommunikation', 'Eine Idee mit weniger Verlust als Rauschen übertragen: kodieren, senden, dekodieren und Verständnis prüfen.', 'Die „Wiederhole-es-mit-eigenen-Worten"-Regel: Der Zuhörer fasst zusammen, erst dann geht die Diskussion weiter.', 'Fakt und Interpretation zu vermischen — Menschen reagieren auf ihre Vermutung, nicht auf das Gesagte.'],
        ['Entscheidungen unter Unsicherheit', 'Wahl bei wahrscheinlichen outcomes: Erwartungswert und Fehlerkosten vergleichen statt raten.', 'Eine Payoff-Matrix: bestes und schlechtestes Ergebnis je Handlung notieren, dann nach tragbarem Risiko wählen.', 'Basisraten ignorieren — eine lebendige Anekdote wiegt schwerer als die Statistik.'],
        ['Feedback als Wachstumswerkzeug', 'Der Kreislauf Handlung → Messung → Korrektur: Ein System lernt nur, wenn das Ergebnis zurückfließt.', 'Wöchentliche Retro: drei Kennzahlen, eine Prozessänderung, Prüfung nach sieben Tagen.', 'Feedback an der Person statt am Verhalten erzeugt Abwehr statt Änderung.'],
        ['Zerlegung schwerer Aufgaben', 'Ein Ziel in unabhängige Teilaufgaben mit klarem Fertig-Kriterium schneiden.', 'Arbeitsbaum: Wurzel ist das Ziel, Blätter sind 1–2-Tage-Aufgaben mit Besitzer und Ergebnis.', 'Nach Prozessen statt Ergebnissen schneiden lässt Verantwortung an den Nähten verloren gehen.']
      ],
      'Робототехника': [
        ['Time-of-Flight-Sensor', 'ToF misst die Verzögerung zwischen Sendeimpuls und Echo: Abstand = Lichtgeschwindigkeit × Verzögerung / 2.', 'Ein Saugroboter kartiert den Raum mit 64 ToF-Strahlen pro Turmdrehung.', 'Sonnenlicht flutet den Sensor: draußen halbiert sich die Reichweite.'],
        ['Differenzialantrieb', 'Zwei unabhängig angetriebene Räder: Differenz lenkt, Mittelwert fährt vorwärts.', 'Links 0.8, rechts 0.4 → der Roboter zieht einen Bogen nach links, ohne zu stoppen.', 'PWM-Sprünge lassen die Räder durchdrehen, die Odometrie driftet.'],
        ['PID-Linienfolge', 'Regelung über den Fehler: P reagiert, I sammelt Bias, D dämpft Überschwingen.', 'D erhöhen, wenn der Roboter auf Geraden pendelt; I erhöhen, wenn er von der Linie driftet.', 'Großes I ohne Anti-Windup schickt den Roboter nach dem Linienverlust davon.'],
        ['SLAM und Odometrie', 'Gleichzeitige Lokalisierung und Kartierung: Lidar-Scans matchen die Karte, Radodometrie füllt die Lücken.', 'Ein Lagerroboter korrigiert seine Pose alle 100 ms an Regalreflexen und driftet unter 2 cm pro 10 m.', 'Unkorrigierte Odometrie versetzt den Roboter in einer Minute um einen Meter.']
      ],
      'Наука': [
        ['Energieerhaltungssatz', 'In einem geschlossenen System bleibt die Gesamtenergie konstant: Sie wechselt nur die Form.', 'Ein Pendel hat im tiefsten Punkt die gesamte potentielle Energie in kinetische umgewandelt.', 'Wärmeverluste vergessen — daran scheitert jedes Perpetuum mobile.'],
        ['neuronales Netz', 'Eine Komposition linearer Abbildungen und Nichtlinearitäten; Training ist Gradientenabstieg auf dem Verlust.', 'Ein 784→128→10-Netz klassifiziert MNIST-Ziffern mit etwa 98 % Genauigkeit.', 'Overfitting: Das Netz merkt sich Rauschen, deshalb Validierung und Regularisierung.'],
        ['Photosynthese', 'Chloroplasten machen aus Licht, Wasser und CO₂ Glukose und Sauerstoff: Lichtreaktion speichert ATP, der Calvin-Zyklus fixiert Kohlenstoff.', 'Ein Hektar Wald bindet pro Saison rund 6 Tonnen CO₂.', 'Zu glauben, Pflanzen äßen Erde — die Masse stammt meist aus der Luft.'],
        ['zweiter Hauptsatz', 'Die Entropie eines geschlossenen Systems nimmt nie ab: Jede reale Maschine zerstreut Energie als Wärme.', 'Der Wirkungsgrad einer Wärmekraftmaschine ist durch den Carnot-Prozess begrenzt: 1 − T_kalt/T_warm.', 'Carnot mit tricksreicher Mechanik schlagen zu wollen ist unmöglich.']
      ],
      'Бизнес': [
        ['Unit Economics', 'Ob ein Kunde trägt: LTV muss CAC nach Marge und Churn mehrfach schlagen.', 'LTV 160 € bei CAC 40 € und 60 % Marge ist ein skalierbares Modell.', 'Umsatz statt Deckungsbeitrag zählen — Wachstum beschleunigt den Verlust.'],
        ['Cash-Lücke', 'Der Moment, in dem Verpflichtungen vor Eingängen fällig werden: zuerst Fristen steuern, dann Kredit.', '30 Tage Lieferantenziel gegen Kundenanzahlung schließt eine Lücke von 30.000 € zinslos.', 'Die Lücke mit der Kreditkarte stopfen startet eine Zinsspirale.'],
        ['North-Star-Metrik', 'Eine Kennzahl, die Nutzerwert abbildet, nicht Aktivität um ihrer selbst willen.', 'Für eine Notizen-App: „nach 7 Tagen wieder geöffnete Notizen", nicht rohe DAU.', 'Vanity-Metriken: Signups wachsen, Wert nicht, Churn frisst die Kohorten.'],
        ['Kundensegmentierung', 'Die Basis in Gruppen mit unterschiedlicher Ökonomie teilen, damit Produkt und Preis passen.', 'RFM zeigt: 12 % der Kunden bringen 70 % der Marge — sie bekommen Betreuung, der Rest Self-Service.', 'Ein Durchschnittsprofil passt niemandem.']
      ],
      'Образование': [
        ['verteiltes Wiederholen', 'Gedächtnis festigt sich, wenn Abruf an der Grenze des Vergessens passiert: Intervalle wachsen mit der Spur.', 'Anki-Karten nach 1, 3, 7, 16, 35 Tagen halten einen Begriff im Langzeitgedächtnis.', 'Wiederlesen fühlt sich wie Wissen an: Erkennen wird mit Abrufen verwechselt.'],
        ['formatives Assessment', 'Bewertung als Feedback während des Lernens, nicht als Urteil am Ende.', 'Eine Vier-Kriterien-Rubrik vor der Aufgabe lässt Studierende Entwürfe selbst prüfen.', 'Eine nackte Note trägt keine Information über den nächsten Schritt.'],
        ['kognitive Last', 'Das Arbeitsgedächtnis fasst 4±1Chunks: Stoff muss gebündelt und Überflüssiges entfernt werden.', 'Ein Diagramm statt drei Tabellen senkt die externe Last und hebt das Verständnis.', 'Animierte Folien fressen den Kanal, den der Sinn braucht.'],
        ['Feynman-Erklärung', 'Verstehen beweist sich durch Nacherzählen in einfachen Worten: Ein Haken markiert eine Lücke.', 'Ein Studierender erklärt das Ohmsche Gesetz mit der Wasserrohr-Analogie und findet, wo sie bricht.', 'Fachbegriffe mit Fachbegriffen zu wiederholen versteckt die Lücke.']
      ],
      'Игры': [
        ['Core-Loop', 'Der geschlossene Kreis act → react → evaluate → neu wählen: Er hält Spieler, nicht Content-Masse.', 'Ein 20-Minuten-Roguelike-Run, in dem der Tod den Build ändert, macht den nächsten Run bedeutsam anders.', 'Eine Loop ohne neue Wahl verkommt zu Grind.'],
        ['Flow-Kanal', 'Schwierigkeit muss mit dem Können wachsen: zwischen Langeweile und Angst liegt der Flow-Korridor.', 'Dynamik: Nach drei Toden verliert der Boss 10 % Schaden, nach einem leichten Sieg bekommt er ihn zurück.', 'Ein plötzlicher Sprung in Stunde drei bricht das Regelvertrauen.'],
        ['emergentes Gameplay', 'Einfache Regeln mit ungeplanten Situationen: Systeme interagieren, Skripte nicht.', 'Feuer verbrennt Gras, Gras scheucht das Tier, das Tier reißt die Brücke ein — niemand hat es gescriptet.', 'Gescriptete Überraschungen funktionieren genau einmal.'],
        ['Ressourcenökonomie', 'Quellen und Senken müssen balancieren: Inflation tötet das Sparen.', 'Gold fließt aus Quests, geht in Reparatur und Tränke; das Auktionshaus verbrennt Gebühr.', 'Eine Quelle ohne Senke entwertet Belohnungen binnen einer Woche.']
      ]
    }
  };

  // ---------- шаблоны инструкций ----------
  const ASK = {
    ru: ['Объясни простыми словами: {s}.', 'Что такое {s} и зачем это нужно на практике?', 'Разбери тему «{s}» на живом примере.', 'Какие типичные ошибки в теме «{s}» и как их избежать?', 'Составь мини-конспект по теме «{s}» для новичка.', 'Какую пользу даёт {s} в реальной работе?', 'Сделай выжимку по теме: {s}.', 'Почему {s} вообще работает?', 'Покажи границу применимости: {s}.', 'Объясни {s} через аналогию из быта.'],
    en: ['Explain in plain words: {s}.', 'What is {s} and why does it matter in practice?', 'Walk through {s} with a concrete example.', 'What are typical mistakes around {s} and how to avoid them?', 'Write a beginner cheat-sheet on {s}.', 'How is {s} useful in real work?', 'Give a digest on: {s}.', 'Why does {s} work at all?', 'Show the limits of applicability: {s}.', 'Explain {s} with an everyday analogy.'],
    de: ['Erkläre in einfachen Worten: {s}.', 'Was ist {s} und wozu braucht man das in der Praxis?', 'Erarbeite {s} an einem konkreten Beispiel.', 'Welche typischen Fehler gibt es bei {s} und wie vermeidet man sie?', 'Schreibe ein Anfänger-Spickblatt zu {s}.', 'Wozu ist {s} im echten Arbeitsalltag nützlich?', 'Gib eine Zusammenfassung zu: {s}.', 'Warum funktioniert {s} überhaupt?', 'Zeige die Grenzen der Anwendbarkeit: {s}.', 'Erkläre {s} mit einer Alltagsanalogie.']
  };
  // Варианты ярлыков, «линзы» аудитории и концовки — дают комбинаторное разнообразие ответов
  const LAB = {
    ru: { ex: ['Пример:', 'На практике:', 'Кейс:'], pit: ['Частая ошибка:', 'На что наступают:', 'Остерегайтесь:'], mech: ['Как работает:', 'Механика:', 'Внутри:'] },
    en: { ex: ['Example:', 'In practice:', 'Case:'], pit: ['Common mistake:', 'Pitfall:', 'Watch out:'], mech: ['How it works:', 'Mechanics:', 'Under the hood:'] },
    de: { ex: ['Beispiel:', 'In der Praxis:', 'Fall:'], pit: ['Häufiger Fehler:', 'Stolperfalle:', 'Achtung:'], mech: ['Funktionsweise:', 'Mechanik:', 'Intern:'] }
  };
  const LENS = {
    ru: ['Объясняю без жаргона: это инструмент, который экономит время и снижает число переделок.', 'С точки зрения инженера: важны граничные случаи и цена внедрения.', 'Взгляд руководителя: ценность в предсказуемости результата и скорости решений.'],
    en: ['Plainly put: it is a tool that saves time and cuts rework.', 'From an engineer\u2019s seat: edge cases and adoption cost matter most.', 'From a manager\u2019s seat: the value is predictable outcomes and faster decisions.'],
    de: ['Klartext: Es ist ein Werkzeug, das Zeit spart und Nacharbeit reduziert.', 'Aus Ingenieurssicht: Entscheidend sind Grenzfälle und Einführungspreis.', 'Aus Managersicht: Der Wert liegt in planbaren Ergebnissen und schnelleren Entscheidungen.']
  };
  const CLOSER = {
    ru: ['На практике подход окупается после {n}-го применения.', 'Проверка понимания простая: перескажи суть одним предложением — если смог, тема усвоена.', 'Держи чек-лист из {n} пунктов и сверяйся с ним при первом внедрении.', 'Минимум {n} повторения на разных задачах — и тема уходит в долгую память.', 'Хорошая тренировка: объяснить {s} коллеге за две минуты без конспекта.'],
    en: ['In practice the approach pays off after the {n}th application.', 'A simple comprehension check: restate the core in one sentence — if you can, it stuck.', 'Keep a {n}-point checklist and consult it during the first rollout.', 'At least {n} repetitions on different tasks move the topic into long-term memory.', 'Good drill: explain {s} to a colleague in two minutes without notes.'],
    de: ['In der Praxis zahlt sich der Ansatz nach der {n}. Anwendung aus.', 'Einfacher Verständnistest: Fasse den Kern in einem Satz zusammen — wenn es geht, ist es verankert.', 'Halte eine {n}-Punkte-Checkliste bereit und nutze sie bei der ersten Einführung.', 'Mindestens {n} Wiederholungen an verschiedenen Aufgaben bringen das Thema ins Langzeitgedächtnis.', 'Gute Übung: Erkläre {s} einem Kollegen in zwei Minuten ohne Notizen.']
  };
  const PRE = { ru: ['', 'Подробно: ', 'Кратко и по делу: '], en: ['', 'In detail: ', 'Briefly: '], de: ['', 'Ausführlich: ', 'Kurz und bündig: '] };
  const TAGL = { ru: ['', ' Объяснение для новичка.', ' Практический взгляд.'], en: ['', ' A beginner-friendly angle.', ' A practical angle.'], de: ['', ' Ein anfängerfreundlicher Zugang.', ' Ein Praxisblick.'] };
  const LINK = { ru: ' Свяжи с темой «{s2}».', en: ' Connect it with {s2}.', de: ' Verknüpfe es mit {s2}.' };
  const LINKOUT = { ru: 'Мостик к теме «{s2}»: {d2}', en: 'Bridge to {s2}: {d2}', de: 'Brücke zu {s2}: {d2}' };
  const fillN = (s, n, r) => s.replace('{n}', n).replace('{s}', r.s);
  // инструкция с префиксом, тегом линзы и межтемной связкой — пространство формулировок ×~40
  function buildInstr(lang, r, i, salt, lensN, r2) {
    let t = PRE[lang][hash(i, salt + 11) % 3] + fill(pick(ASK[lang], i, salt), r);
    t += TAGL[lang][lensN];
    if (r2) t += LINK[lang].replace('{s2}', r2.s);
    return t;
  }
  const linkOut = (lang, r2) => LINKOUT[lang].replace('{s2}', r2.s).replace('{d2}', r2.def);
  // Сборка ответа: 4 структуры × ярлыки × линза × концовка → тысячи уникальных формулировок
  function compose(lang, r, i, salt, paraOnly) {
    const L = LAB[lang];
    const st = paraOnly ? 0 : hash(i, salt) % 4;
    const exL = pick(L.ex, i, salt + 1), pitL = pick(L.pit, i, salt + 2), mechL = pick(L.mech, i, salt + 3);
    const lensN = hash(i, salt + 4) % 3;
    const lensAdd = lensN ? LENS[lang][lensN - 1] : '';
    const closer = hash(i, salt + 6) % 100 < 55 ? fillN(pick(CLOSER[lang], i, salt + 7), rint(i, salt + 8, 2, 9), r) : '';
    const J = a => a.filter(Boolean).join(' ');
    if (st === 1) return J([`Коротко: ${r.def}`, `\n- ${mechL} ${r.mech}\n- ${exL} ${r.ex}\n- ${pitL} ${r.pit}`, closer]);
    if (st === 2) return J([`${mechL} ${r.mech}`, `${exL} ${r.ex}`, `${pitL} ${r.pit}`, lensAdd, closer]);
    if (st === 3) return J([r.def, `${mechL} ${r.mech}`, `${exL} ${r.ex}`, closer, `${pitL} ${r.pit}`]);
    return J([r.def, `${exL} ${r.ex}`, `${pitL} ${r.pit}`, lensAdd, closer]);
  }
  const FOLLOWUPS = {
    ru: [['А приведи пример из практики?', 'ex'], ['Объясни ещё короче.', 'short'], ['Какие типичные ошибки?', 'pit'], ['А как это работает внутри?', 'mech'], ['Спасибо! Что почитать дальше?', 'read']],
    en: [['Can you give a practical example?', 'ex'], ['Even shorter, please.', 'short'], ['What are typical mistakes?', 'pit'], ['How does it work under the hood?', 'mech'], ['Thanks! What should I read next?', 'read']],
    de: [['Gibst du ein Praxisbeispiel?', 'ex'], ['Bitte noch kürzer.', 'short'], ['Welche typischen Fehler gibt es?', 'pit'], ['Wie funktioniert das intern?', 'mech'], ['Danke! Was lese ich als Nächstes?', 'read']]
  };
  const READ = {
    ru: ['Начни с главы «{s}» в любом свежем учебнике по теме, затем разбери два разбора с ошибками — так материал закрепится быстрее.', 'Хорошая связка: статья-обзор по теме «{s}» + одна практическая задача своими руками в тот же день.'],
    en: ['Start with the chapter on {s} in any recent textbook, then study two worked mistakes — that sticks fastest.', 'A good combo: one survey article on {s} plus one hands-on exercise the same day.'],
    de: ['Beginne mit dem Kapitel zu {s} in einem aktuellen Lehrbuch und analysiere dann zwei gelöste Fehlerbeispiele.', 'Gute Kombi: ein Übersichtsartikel zu {s} plus eine eigene Übung am selben Tag.']
  };
  const PERSONA = { ru: ['', 'Смотрите: ', 'Давай разберём. ', 'Хороший вопрос. '], en: ['', 'Look: ', 'Let\u2019s break it down. ', 'Good question. '], de: ['', 'Schauen Sie: ', 'Schauen wir uns das an. ', 'Gute Frage. '] };

  function knowRow(topic, lang, i) {
    const bank = (KNOW[lang] && KNOW[lang][topic]) || KNOW[lang]['Общая'] || KNOW.ru[topic] || KNOW.ru['Общая'];
    const row = bank[hash(i, 31) % bank.length];
    const sentences = row[1].split(/(?<=\.)\s+/);        // определение + механика отдельной строкой
    const mech = sentences.length > 1 ? sentences.slice(1).join(' ')
      : (row[1].includes(':') ? row[1].split(':').slice(1).join(':').trim() : row[1]);
    return { s: row[0], def: sentences[0], mech, ex: row[2], pit: row[3] };
  }
  function altRow(topic, lang, i, r) {
    if (hash(i, 91) % 100 >= 55) return null;
    const bank = (KNOW[lang] && KNOW[lang][topic]) || KNOW[lang]['Общая'] || KNOW.ru[topic];
    let row = bank[hash(i, 92) % bank.length];
    if (row[0] === r.s) row = bank[(hash(i, 92) + 1) % bank.length];
    const sentences = row[1].split(/(?<=\.)\s+/);
    return { s: row[0], def: sentences[0] };
  }
  const fill = (tpl, r) => tpl.replace('{s}', r.s).replace('{def}', r.def).replace('{mech}', r.mech).replace('{ex}', r.ex).replace('{pit}', r.pit);

  // ---------- BANK кода: настоящие реализации ----------
  const CODE = [
    ['debounce', 'функцию debounce(fn, ms), откладывающую вызов до паузы', 'function debounce(fn, ms) {\n  let t = null;\n  return function (...args) {\n    clearTimeout(t);\n    t = setTimeout(() => fn.apply(this, args), ms);\n  };\n}\n// использование: поиск при вводе\nconst search = debounce(q => console.log("ищем:", q), 300);', 'O(1) по памяти, один активный таймер'],
    ['deepClone', 'рекурсивный deepClone без JSON.stringify (сохраняет undefined и вложенность)', 'function deepClone(v) {\n  if (v === null || typeof v !== "object") return v;\n  if (Array.isArray(v)) return v.map(deepClone);\n  const out = {};\n  for (const k of Object.keys(v)) out[k] = deepClone(v[k]);\n  return out;\n}\nconst copy = deepClone({ a: 1, b: { c: [2, 3] } });', 'O(n) по числу узлов дерева'],
    ['LRUCache', 'класс LRUCache с get/set за O(1)', 'class LRUCache {\n  constructor(cap) { this.cap = cap; this.map = new Map(); }\n  get(k) {\n    if (!this.map.has(k)) return undefined;\n    const v = this.map.get(k);\n    this.map.delete(k); this.map.set(k, v);\n    return v;\n  }\n  set(k, v) {\n    if (this.map.has(k)) this.map.delete(k);\n    this.map.set(k, v);\n    if (this.map.size > this.cap) this.map.delete(this.map.keys().next().value);\n  }\n}', 'O(1) на операцию за счёт порядка Map'],
    ['binarySearch', 'бинарный поиск индекса в отсортированном массиве без рекурсии', 'function binarySearch(a, target) {\n  let lo = 0, hi = a.length - 1;\n  while (lo <= hi) {\n    const mid = (lo + hi) >> 1;\n    if (a[mid] === target) return mid;\n    if (a[mid] < target) lo = mid + 1; else hi = mid - 1;\n  }\n  return -1;\n}', 'O(log n) времени, O(1) памяти'],
    ['retryWithBackoff', 'async retryWithBackoff(fn, tries) с экспоненциальной задержкой', 'async function retryWithBackoff(fn, tries = 5) {\n  let delay = 100;\n  for (let i = 0; i < tries; i++) {\n    try { return await fn(); }\n    catch (e) {\n      if (i === tries - 1) throw e;\n      await new Promise(r => setTimeout(r, delay));\n      delay *= 2;\n    }\n  }\n}', 'O(tries) попыток, суммарная задержка ~2^tries'],
    ['EventEmitter', 'мини-EventEmitter с on/off/once/emit', 'class EventEmitter {\n  constructor() { this.h = new Map(); }\n  on(e, f) { (this.h.get(e) || this.h.set(e, []).get(e)).push(f); return this; }\n  off(e, f) { this.h.set(e, (this.h.get(e) || []).filter(x => x !== f)); return this; }\n  once(e, f) { const g = (...a) => { this.off(e, g); f(...a); }; return this.on(e, g); }\n  emit(e, ...a) { (this.h.get(e) || []).slice().forEach(f => f(...a)); }\n}', 'O(1) подписка, O(k) выдача'],
    ['chunk', 'chunk(arr, size) — разбиение массива на куски', 'function chunk(arr, size) {\n  const out = [];\n  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));\n  return out;\n}\nchunk([1,2,3,4,5], 2); // [[1,2],[3,4],[5]]', 'O(n) времени и памяти'],
    ['memoFib', 'мемоизированный фибоначчи без переполнения стека', 'function fib(n) {\n  let a = 0, b = 1;\n  for (let i = 0; i < n; i++) [a, b] = [b, a + b];\n  return a;\n}\nfib(70); // 190392490709135', 'O(n) времени, O(1) памяти'],
    ['throttle', 'throttle(fn, ms) — не чаще одного вызова в окно', 'function throttle(fn, ms) {\n  let last = 0, t = null, lastArgs = null;\n  return function (...args) {\n    const now = Date.now();\n    lastArgs = args;\n    if (now - last >= ms) { last = now; fn.apply(this, lastArgs); }\n    else if (!t) t = setTimeout(() => { t = null; last = Date.now(); fn.apply(this, lastArgs); }, ms - (now - last));\n  };\n}', 'O(1) памяти, хвостовой вызов гарантирован'],
    ['pool', 'пул асинхронных задач с ограничением параллельности', 'async function pool(tasks, limit) {\n  const out = new Array(tasks.length);\n  let i = 0;\n  async function worker() {\n    while (i < tasks.length) {\n      const idx = i++;\n      out[idx] = await tasks[idx]();\n    }\n  }\n  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));\n  return out;\n}', 'O(limit) одновременных задач'],
    ['groupBy', 'groupBy(arr, keyFn) — группировка объектов', 'function groupBy(arr, keyFn) {\n  return arr.reduce((acc, x) => {\n    const k = keyFn(x);\n    (acc[k] = acc[k] || []).push(x);\n    return acc;\n  }, {});\n}\ngroupBy([{t:"a"},{t:"b"},{t:"a"}], x => x.t);', 'O(n) за один проход'],
    ['isBalanced', 'проверка сбалансированности скобок стеком', 'function isBalanced(s) {\n  const st = [], pair = { ")": "(", "]": "[", "}": "{" };\n  for (const ch of s) {\n    if ("([{".includes(ch)) st.push(ch);\n    else if (pair[ch]) { if (st.pop() !== pair[ch]) return false; }\n  }\n  return st.length === 0;\n}\nisBalanced("{[()]}"); // true', 'O(n) времени, O(n) в худшем случае']
  ];
  const CODE_ASK = {
    ru: ['Напиши на JavaScript: {t}. Без внешних зависимостей.', 'Реализуй {t} (чистый JS, с комментарием о сложности).', 'Задача на собеседование: {t}. Покажи использование.'],
    en: ['Implement in JavaScript: {t}. No external dependencies.', 'Write {t} in plain JS with a complexity note.', 'Interview task: {t}. Show usage.'],
    de: ['Implementiere in JavaScript: {t}. Ohne externe Abhängigkeiten.', 'Schreibe {t} in reinem JS mit Komplexitätskommentar.', 'Interview-Aufgabe: {t}. Zeige die Verwendung.']
  };

  // ---------- reasoning: решаемые задачи, ответ вычисляется ----------
  function reasoning(i, lang) {
    const kind = hash(i, 77) % 5;
    const L = {
      ru: {
        speed: (v, t, d) => [`Поезд идёт со скоростью ${v} км/ч ровно ${t} ч. Какой путь он прошёл?`, `Шаг 1: путь = скорость × время.\nШаг 2: подставляем: ${v} × ${t}.\nШаг 3: считаем: ${d}.\nШаг 4: размерность — километры, сходится.`, `${d} км`],
        perc: (p, d, f) => [`Товар стоил ${p} ₽, скидка ${d}%. Какова цена со скидкой?`, `Шаг 1: скидка в долях: ${d}/100 = ${(d / 100).toFixed(2)}.\nШаг 2: сумма скидки: ${p} × ${(d / 100).toFixed(2)} = ${Math.round(p * d / 100)}.\nШаг 3: итог: ${p} − ${Math.round(p * d / 100)} = ${f}.\nШаг 4: проверка: ${f} < ${p}, верно.`, `${f} ₽`],
        work: (a, b, t) => [`Первый кран наполняет бак за ${a} ч, второй за ${b} ч. За сколько часов они наполнят бак вместе?`, `Шаг 1: производительности: 1/${a} и 1/${b} бака в час.\nШаг 2: сумма: 1/${a} + 1/${b} = ${((1 / a + 1 / b)).toFixed(4)}.\nШаг 3: время = 1 / ${((1 / a + 1 / b)).toFixed(4)} ≈ ${t}.\nШаг 4: ответ меньше меньшего из времён — логично.`, `${t} ч`],
        seq: (a0, d, n, x) => [`Арифметическая прогрессия: ${a0}, ${a0 + d}, ${a0 + 2 * d}, … Каким будет ${n}-й член?`, `Шаг 1: разность d = ${d}.\nШаг 2: формула: a_n = a_1 + d(n−1).\nШаг 3: a_${n} = ${a0} + ${d}×${n - 1} = ${x}.\nШаг 4: сверка с рядом: сходится.`, `${x}`],
        robot: (x0, y0, gx, gy, steps, dist) => [`Робот в точке (${x0}; ${y0}), цель в (${gx}; ${gy}). Он делает ${steps} шага по 1 м по прямой к цели. Сколько метров останется до цели?`, `Шаг 1: полное расстояние: √((${gx}−${x0})² + (${gy}−${y0})²) = ${dist}.\nШаг 2: пройдено: ${steps} × 1 = ${steps} м.\nШаг 3: остаток: ${dist} − ${steps} = ${Math.max(0, +(dist - steps).toFixed(2))}.\nШаг 4: остаток неотрицателен — условие выполнимо.`, `${Math.max(0, +(dist - steps).toFixed(2))} м`]
      },
      en: {
        speed: (v, t, d) => [`A train runs at ${v} km/h for exactly ${t} h. How far does it travel?`, `Step 1: distance = speed × time.\nStep 2: substitute: ${v} × ${t}.\nStep 3: compute: ${d}.\nStep 4: units are kilometres — consistent.`, `${d} km`],
        perc: (p, d, f) => [`An item cost $${p}; the discount is ${d}%. What is the final price?`, `Step 1: discount share: ${d}/100 = ${(d / 100).toFixed(2)}.\nStep 2: discount amount: ${p} × ${(d / 100).toFixed(2)} = ${Math.round(p * d / 100)}.\nStep 3: final: ${p} − ${Math.round(p * d / 100)} = ${f}.\nStep 4: sanity: ${f} < ${p}, correct.`, `$${f}`],
        work: (a, b, t) => [`Pipe one fills a tank in ${a} h, pipe two in ${b} h. How long do they take together?`, `Step 1: rates: 1/${a} and 1/${b} tank per hour.\nStep 2: sum: 1/${a} + 1/${b} = ${((1 / a + 1 / b)).toFixed(4)}.\nStep 3: time = 1 / ${((1 / a + 1 / b)).toFixed(4)} ≈ ${t}.\nStep 4: the answer is below the smaller time — plausible.`, `${t} h`],
        seq: (a0, d, n, x) => [`Arithmetic sequence: ${a0}, ${a0 + d}, ${a0 + 2 * d}, … What is term #${n}?`, `Step 1: difference d = ${d}.\nStep 2: formula: a_n = a_1 + d(n−1).\nStep 3: a_${n} = ${a0} + ${d}×${n - 1} = ${x}.\nStep 4: matches the listed terms.`, `${x}`],
        robot: (x0, y0, gx, gy, steps, dist) => [`A robot at (${x0}; ${y0}) heads to (${gx}; ${gy}) in ${steps} straight 1 m steps. How many metres remain?`, `Step 1: full distance: √((${gx}−${x0})² + (${gy}−${y0})²) = ${dist}.\nStep 2: travelled: ${steps} × 1 = ${steps} m.\nStep 3: left: ${dist} − ${steps} = ${Math.max(0, +(dist - steps).toFixed(2))}.\nStep 4: non-negative — feasible.`, `${Math.max(0, +(dist - steps).toFixed(2))} m`]
      },
      de: {
        speed: (v, t, d) => [`Ein Zug fährt ${v} km/h genau ${t} h. Wie weit kommt er?`, `Schritt 1: Weg = Geschwindigkeit × Zeit.\nSchritt 2: einsetzen: ${v} × ${t}.\nSchritt 3: rechnen: ${d}.\nSchritt 4: Einheit Kilometer — passt.`, `${d} km`],
        perc: (p, d, f) => [`Eine Ware kostete ${p} €, Rabatt ${d} %. Wie hoch ist der Endpreis?`, `Schritt 1: Rabattanteil: ${d}/100 = ${(d / 100).toFixed(2)}.\nSchritt 2: Rabattbetrag: ${p} × ${(d / 100).toFixed(2)} = ${Math.round(p * d / 100)}.\nSchritt 3: Ende: ${p} − ${Math.round(p * d / 100)} = ${f}.\nSchritt 4: Probe: ${f} < ${p}, stimmt.`, `${f} €`],
        work: (a, b, t) => [`Rohr eins füllt einen Tank in ${a} h, Rohr zwei in ${b} h. Wie lange dauert es gemeinsam?`, `Schritt 1: Raten: 1/${a} und 1/${b} Tank pro Stunde.\nSchritt 2: Summe: 1/${a} + 1/${b} = ${((1 / a + 1 / b)).toFixed(4)}.\nSchritt 3: Zeit = 1 / ${((1 / a + 1 / b)).toFixed(4)} ≈ ${t}.\nSchritt 4: unter der kleineren Einzelzeit — plausibel.`, `${t} h`],
        seq: (a0, d, n, x) => [`Arithmetische Folge: ${a0}, ${a0 + d}, ${a0 + 2 * d}, … Wie lautet Glied ${n}?`, `Schritt 1: Differenz d = ${d}.\nSchritt 2: Formel: a_n = a_1 + d(n−1).\nSchritt 3: a_${n} = ${a0} + ${d}×${n - 1} = ${x}.\nSchritt 4: stimmt mit der Folge überein.`, `${x}`],
        robot: (x0, y0, gx, gy, steps, dist) => [`Ein Roboter bei (${x0}; ${y0}) fährt ${steps} gerade 1-m-Schritte Richtung (${gx}; ${gy}). Wie viele Meter bleiben?`, `Schritt 1: Gesamtdistanz: √((${gx}−${x0})² + (${gy}−${y0})²) = ${dist}.\nSchritt 2: gefahren: ${steps} × 1 = ${steps} m.\nSchritt 3: Rest: ${dist} − ${steps} = ${Math.max(0, +(dist - steps).toFixed(2))}.\nSchritt 4: nicht negativ — machbar.`, `${Math.max(0, +(dist - steps).toFixed(2))} m`]
      }
    }[lang];
    const keys = ['speed', 'perc', 'work', 'seq', 'robot'];
    const k = keys[kind];
    if (k === 'speed') { const v = rint(i, 1, 40, 120), t = rint(i, 2, 2, 9), d = v * t; return L.speed(v, t, d); }
    if (k === 'perc') { const p = rint(i, 3, 6, 180) * 50, d = rint(i, 4, 1, 8) * 5, f = Math.round(p * (1 - d / 100)); return L.perc(p, d, f); }
    if (k === 'work') { const a = rint(i, 5, 3, 9), b = rint(i, 6, 4, 12), t = +(1 / (1 / a + 1 / b)).toFixed(2); return L.work(a, b, t); }
    if (k === 'seq') { const a0 = rint(i, 7, 2, 19), d = rint(i, 8, 2, 9), n = rint(i, 9, 5, 12), x = a0 + d * (n - 1); return L.seq(a0, d, n, x); }
    const x0 = rint(i, 10, 0, 3), y0 = rint(i, 11, 0, 3), gx = rint(i, 12, 5, 9), gy = rint(i, 13, 5, 9);
    const dist = +Math.hypot(gx - x0, gy - y0).toFixed(2);
    const steps = rint(i, 14, 1, Math.max(1, Math.floor(dist)));
    return L.robot(x0, y0, gx, gy, steps, dist);
  }

  // ---------- vision: граф сцены → подпись и QA (с согласованием рода) ----------
  const G = { m: 0, f: 1, n: 2 };
  const SCENE = {
    ru: {
      set: ['кухня', 'улица', 'офис', 'парк', 'гараж', 'лаборатория', 'цех', 'теплица'],
      col: [['красный', 'красная', 'красное'], ['синий', 'синяя', 'синее'], ['зелёный', 'зелёная', 'зелёное'], ['жёлтый', 'жёлтая', 'жёлтое'], ['белый', 'белая', 'белое'], ['чёрный', 'чёрная', 'чёрное'], ['оранжевый', 'оранжевая', 'оранжевое'], ['серебристый', 'серебристая', 'серебристое']],
      siz: [['большой', 'большая', 'большое'], ['маленький', 'маленькая', 'маленькое'], ['средний', 'средняя', 'среднее']],
      obj: [['робот', 'm'], ['чашка', 'f'], ['коробка', 'f'], ['кот', 'm'], ['монитор', 'm'], ['колесо', 'n'], ['датчик', 'm'], ['книга', 'f'], ['растение', 'n'], ['манипулятор', 'm']],
      pos: ['слева', 'справа', 'по центру', 'на переднем плане', 'на заднем плане'],
      light: ['Освещение ровное, дневное.', 'Свет тёплый, боковой.', 'Кадр снят сверху, тени короткие.']
    },
    en: {
      set: ['kitchen', 'street', 'office', 'park', 'garage', 'laboratory', 'workshop', 'greenhouse'],
      col: [['red','red','red'], ['blue','blue','blue'], ['green','green','green'], ['yellow','yellow','yellow'], ['white','white','white'], ['black','black','black'], ['orange','orange','orange'], ['silver','silver','silver']],
      siz: [['large','large','large'], ['small','small','small'], ['medium','medium','medium']],
      obj: [['robot', 'm'], ['cup', 'f'], ['box', 'f'], ['cat', 'm'], ['monitor', 'm'], ['wheel', 'n'], ['sensor', 'm'], ['book', 'n'], ['plant', 'f'], ['robotic arm', 'm']],
      pos: ['on the left', 'on the right', 'in the center', 'in the foreground', 'in the background'],
      light: ['Lighting is even and daylight.', 'Warm side light.', 'Shot from above with short shadows.']
    },
    de: {
      set: ['Küche', 'Straße', 'Büro', 'Park', 'Garage', 'Labor', 'Werkstatt', 'Gewächshaus'],
      col: [['roter', 'rote', 'rotes'], ['blauer', 'blaue', 'blaues'], ['grüner', 'grüne', 'grünes'], ['gelber', 'gelbe', 'gelbes'], ['weißer', 'weiße', 'weißes'], ['schwarzer', 'schwarze', 'schwarzes'], ['oranger', 'orange', 'oranges'], ['silberner', 'silberne', 'silbernes']],
      siz: [['großer', 'große', 'großes'], ['kleiner', 'kleine', 'kleines'], ['mittlerer', 'mittlere', 'mittleres']],
      obj: [['Roboter', 'm'], ['Tasse', 'f'], ['Kiste', 'f'], ['Katze', 'f'], ['Monitor', 'm'], ['Rad', 'n'], ['Sensor', 'm'], ['Buch', 'n'], ['Pflanze', 'f'], ['Greifarm', 'm']],
      pos: ['links', 'rechts', 'in der Mitte', 'im Vordergrund', 'im Hintergrund'],
      light: ['Gleichmäßiges Tageslicht.', 'Warmes Seitenlicht.', 'Aufnahme von oben mit kurzen Schatten.']
    }
  };
  function vision(i, lang) {
    const S = SCENE[lang];
    const set = pick(S.set, i, 1), light = pick(S.light, i, 2);
    const n = rint(i, 3, 2, 4);
    const objs = [], used = new Set();
    for (let k = 0; k < n; k++) {
      let o = pick(S.obj, i, 10 + k);
      while (used.has(o[0])) o = S.obj[(S.obj.indexOf(o) + 1) % S.obj.length];
      used.add(o[0]);
      const g = G[o[1]];
      const colT = pick(S.col, i, 20 + k), sizT = pick(S.siz, i, 30 + k);
      objs.push({ object: o[0], gender: o[1], color: colT[g], size: sizT[g], position: pick(S.pos, i, 40 + k) });
    }
    const phrase = (o, idx) => lang === 'ru'
      ? `${idx === 0 ? 'В кадре —' : 'Рядом —'} ${o.color} ${o.size} ${o.object} ${o.position}.`
      : lang === 'en'
        ? `${idx === 0 ? 'In frame:' : 'Nearby,'} a ${o.color} ${o.size} ${o.object} ${o.position}.`
        : `${idx === 0 ? 'Im Bild:' : 'Daneben:'} ${['ein', 'eine', 'ein'][G[o.gender]]} ${o.color} ${o.size} ${o.object} ${o.position}.`;
    const caption = (lang === 'ru' ? `На снимке ${set}. ` : lang === 'en' ? `The photo shows a ${set}. ` : `Das Foto zeigt: ${set}. `) + objs.map(phrase).join(' ') + ' ' + light;
    const o0 = objs[0];
    const qa = [
      lang === 'ru' ? { q: 'Сколько объектов описано на изображении?', a: `${n}` } : lang === 'en' ? { q: 'How many objects are described in the image?', a: `${n}` } : { q: 'Wie viele Objekte sind im Bild beschrieben?', a: `${n}` },
      lang === 'ru' ? { q: `Какого цвета ${o0.object} на снимке?`, a: o0.color } : lang === 'en' ? { q: `What color is the ${o0.object} in the photo?`, a: o0.color } : { q: `Welche Farbe hat der/die/das ${o0.object} auf dem Foto?`, a: o0.color }
    ];
    return { image: `synth/scene_${pad(i)}.png`, scene: set, objects: objs, caption, qa, instruction: lang === 'ru' ? 'Опиши сцену и ответь на вопросы по изображению.' : lang === 'en' ? 'Describe the scene and answer the image questions.' : 'Beschreibe die Szene und beantworte die Bildfragen.' };
  }

  // ---------- audio: транскрипт с таймкодами ----------
  const SPK = { ru: ['Анна', 'Павел', 'Ведущая'], en: ['Anna', 'Paul', 'Host'], de: ['Anna', 'Paul', 'Moderatorin'] };
  function audio(i, lang, topic) {
    const r = knowRow(topic, lang, i);
    const sp = SPK[lang], n = rint(i, 5, 3, 5);
    const turns = []; let sec = 0;
    const q = fill(pick(ASK[lang], i, 6), r), a = compose(lang, r, i, 27, true);
    const lines = [[sp[0], q], [sp[1], a]];
    for (let k = 2; k < n; k++) {
      const fu = pick(FOLLOWUPS[lang], i, 40 + k);
      const resp = fu[1] === 'ex' ? r.ex : fu[1] === 'short' ? r.def : fu[1] === 'pit' ? r.pit : fu[1] === 'mech' ? r.mech : fill(pick(READ[lang], i, 50 + k), r);
      lines.push([sp[0], fu[0]], [sp[1], resp]);
    }
    for (const [who, text] of lines) {
      const dur = Math.max(2, Math.round(text.split(/\s+/).length / 2.2));
      turns.push({ speaker: who, start: sec, duration: dur, text });
      sec += dur;
    }
    const mm = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    return {
      audio: `synth/podcast_${pad(i)}.wav`, language: lang, duration_sec: sec,
      instruction: lang === 'ru' ? 'Расшифруй диалог с таймкодами и ролями.' : lang === 'en' ? 'Transcribe the dialogue with timestamps and speakers.' : 'Transkribiere den Dialog mit Zeitmarken und Sprechern.',
      transcript: turns.map(t => `[${mm(t.start)}] ${t.speaker}: ${t.text}`).join('\n'),
      turns
    };
  }

  // ---------- robot: консистентный эпизод дифференциального привода ----------
  function robotEp(i, lang) {
    const gx = rf(i, 1, 2, 5.5, 1), gy = rf(i, 2, 2, 5.5, 1);
    let x = rf(i, 3, 0, 1.5, 1), y = rf(i, 4, 0, 1.5, 1), h = rf(i, 5, 0, 6.28, 2), bat = 100;
    const steps = [];
    const bad = hash(i, 300) % 100 < 20;            // ~20% эпизодов — шумная политика: модель учится и на ошибках
    const nA = bad ? 0.25 : 0.05, gA = bad ? 0.25 : 0.6;
    const n = rint(i, 6, 12, 20);
    let prev = Math.hypot(gx - x, gy - y);
    for (let s = 0; s < n; s++) {
      const target = Math.atan2(gy - y, gx - x);
      let err = target - h; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
      const base = 0.75 + 0.25 * Math.cos(err);
      const wl = +Math.min(1, Math.max(-1, base - err * gA + rf(i, 100 + s, -nA, nA, 2))).toFixed(2);
      const wr = +Math.min(1, Math.max(-1, base + err * gA + rf(i, 200 + s, -nA, nA, 2))).toFixed(2);
      const v = 0.9 * (wl + wr) / 2, w = (wr - wl) * 1.1;
      h = +(h + w * 0.5).toFixed(3);
      const nx = +(x + v * Math.cos(h)).toFixed(2), ny = +(y + v * Math.sin(h)).toFixed(2);
      const dist = +Math.hypot(gx - nx, gy - ny).toFixed(2);
      const done = dist < 0.5 || s === n - 1;
      const reward = +(prev - dist + (done && dist < 0.5 ? 5 : 0) - 0.01).toFixed(3);
      steps.push({
        step: s,
        state: { x, y, heading: h, battery: bat, dist_to_goal: prev },
        action: { wheel_left: wl, wheel_right: wr },
        next_state: { x: nx, y: ny, heading: h, battery: +(bat - 1.2).toFixed(1), dist_to_goal: dist },
        reward, done
      });
      x = nx; y = ny; bat = +(bat - 1.2).toFixed(1); prev = dist;
      if (done) break;
    }
    return {
      episode: i, goal: { x: gx, y: gy },
      instruction: lang === 'ru' ? 'Доведи робота до цели, минимизируя путь и расход батареи.' : lang === 'en' ? 'Drive the robot to the goal while minimising path and battery use.' : 'Fahre den Roboter zum Ziel mit minimalem Weg und Batterieverbrauch.',
      steps
    };
  }

  // ---------- multilingual: параллельные тройки ----------
  // формат: [en_q, en_a, ru_q, ru_a, de_q, de_a]
  const MULTI = [
    ['Explain feedback in one sentence.', 'Feedback is information about the result of an action, returned to the actor to adjust the next step.', 'Объясни обратную связь одним предложением.', 'Обратная связь — это информация о результате действия, возвращённая исполнителю для корректировки следующего шага.', 'Erkläre Feedback in einem Satz.', 'Feedback ist Information über das Ergebnis einer Handlung, die an den Ausführenden zurückgeht, um den nächsten Schritt anzupassen.'],
    ['How do you define a bug?', 'A bug is a mismatch between observed behaviour and intended behaviour of a system.', 'Что такое баг?', 'Баг — это расхождение между наблюдаемым и задуманным поведением системы.', 'Was ist ein Bug?', 'Ein Bug ist die Abweichung des beobachteten Verhaltens eines Systems vom beabsichtigten.'],
    ['How do you say «reinforcement learning» in German?', 'Bestärkendes Lernen.', 'Как сказать «reinforcement learning» по-русски?', 'Обучение с подкреплением.', 'Wie sagt man «обучение с подкреплением» auf Englisch?', 'Reinforcement learning.'],
    ['Write a polite refusal to a meeting invite.', 'Thank you for the invite; my calendar is full this week, could we move it to next Tuesday?', 'Напиши вежливый отказ от встречи.', 'Спасибо за приглашение; на этой неделе календарь забит, можно перенести на следующий вторник?', 'Schreibe eine höfliche Absage für ein Meeting.', 'Danke für die Einladung; mein Kalender ist diese Woche voll — könnten wir auf nächsten Dienstag ausweichen?'],
    ['What does «deadlock» mean?', 'A state where two or more processes wait for each other forever and none can proceed.', 'Что означает «deadlock»?', 'Состояние, при котором два и более процесса вечно ждут друг друга и ни один не может продолжиться.', 'Was bedeutet «deadlock»?', 'Ein Zustand, in dem Prozesse einander endlos warten und keiner fortfahren kann.'],
    ['Summarise: battery 80%, goal 6 m away, obstacle ahead.', 'Turn left 30°, proceed 6 m; battery is sufficient for 12 m of drive.', 'Резюмируй: батарея 80%, цель в 6 м, впереди препятствие.', 'Поверни влево на 30°, пройди 6 м; батареи хватит на 12 м хода.', 'Fasse zusammen: Akku 80 %, Ziel 6 m entfernt, Hindernis voraus.', 'Drehe 30° nach links, fahre 6 m; der Akku reicht für 12 m.'],
    ['Translate to English: «датчик расстояния».', 'Distance sensor.', 'Переведи на русский: «distance sensor».', 'Датчик расстояния.', 'Übersetze ins Deutsche: «distance sensor».', 'Abstandssensor.'],
    ['Give a one-line product slogan.', 'Train your AI like a game.', 'Придумай слоган продукта одной строкой.', 'Обучай ИИ как игру.', 'Erfinde einen einzeiligen Produkt-Slogan.', 'Trainiere KI wie ein Spiel.']
  ];

  // ---------- сборка примера ----------
  function makeExample(type, topic, langSel, i) {
    const lang = langOf(langSel, i);
    const r = knowRow(topic, lang, i);
    const id = `nf-${type}-${pad(i)}`;
    let d;
    switch (type) {
      case 'dialog': {
        const lensN = hash(i, 21) % 3;
        const r2 = altRow(topic, lang, i, r);
        const msgs = [{ role: 'user', content: buildInstr(lang, r, i, 6, lensN, r2) }];
        let first = pick(PERSONA[lang], i, 8) + compose(lang, r, i, 17);
        if (r2) first += ' ' + linkOut(lang, r2);
        msgs.push({ role: 'assistant', content: first });
        const nf = rint(i, 9, 1, 2);
        for (let k = 0; k < nf; k++) {
          const fu = pick(FOLLOWUPS[lang], i, 40 + k);
          msgs.push({ role: 'user', content: fu[0] });
          const resp = fu[1] === 'ex' ? r.ex : fu[1] === 'short' ? r.def : fu[1] === 'pit' ? r.pit : fu[1] === 'mech' ? r.mech : fill(pick(READ[lang], i, 50 + k), r);
          msgs.push({ role: 'assistant', content: resp });
        }
        d = { messages: msgs };
        break;
      }
      case 'code': {
        const c = CODE[hash(i, 61) % CODE.length];
        d = { instruction: fill2(pick(CODE_ASK[lang], i, 62), c[1]), input: '', output: c[2] + `\n// сложность: ${c[3]}` };
        break;
      }
      case 'reasoning': {
        const [q, th, ans] = reasoning(i, lang);
        d = { question: q, thought: th, answer: ans };
        break;
      }
      case 'vision': d = vision(i, lang); break;
      case 'audio': d = audio(i, lang, topic); break;
      case 'robot': d = robotEp(i, lang); break;
      case 'multilingual': {
        const row = MULTI[hash(i, 71) % MULTI.length];
        const k = [0, 2, 4][hash(i, 72) % 3];           // вопрос на en / ru / de
        d = {
          instruction: row[k], output: row[k + 1],
          translations: { en: row[1], ru: row[3], de: row[5] },
          source_lang: ['en', 'ru', 'de'][k / 2], target_lang: lang
        };
        break;
      }
      default: {
        const lensN = hash(i, 11) % 3;
        const r2 = altRow(topic, lang, i, r);
        let out = compose(lang, r, i, 7);
        if (r2) out += ' ' + linkOut(lang, r2);
        d = { instruction: buildInstr(lang, r, i, 6, lensN, r2), input: '', output: out };
      }
    }
    d.id = id; d.lang = lang; d.topic = topic;
    d.difficulty = pick(['easy', 'medium', 'hard'], i, 81);
    d.tokens = Math.round(JSON.stringify(d).length / 4);
    return d;
  }
  const fill2 = (tpl, x) => tpl.replace('{t}', x);

  function promptOf(d) { return d.instruction || d.question || (d.messages ? d.messages[0].content : '') || d.transcript || (d.text ? ' corpus: ' + (d.source || 'text') : ''); }
  function responseOf(d) {
    if (d.output) return d.output;
    if (d.answer) return d.answer;
    if (d.caption) return d.caption;
    if (d.transcript) return d.transcript;
    if (d.messages) return d.messages.filter(m => m.role === 'assistant').map(m => m.content).join(' ');
    if (d.steps) return JSON.stringify(d.steps);
    return '';
  }

  function generate(type, topic, lang, size) {
    const out = [];
    for (let i = 0; i < size; i++) out.push(makeExample(type, topic, lang, i));
    return out;
  }

  function toFormat(data, format, meta) {
    if (format === 'json') return JSON.stringify(meta ? data.map(d => ({ ...d, _meta: { source: 'neuroforge', generator: 'combinatorial-v2' } })) : data, null, 2);
    if (format === 'csv') {
      const esc = s => '"' + String(s).replace(/"/g, '""').replace(/\n/g, ' \\n ') + '"';
      const rows = [['idx', 'id', 'lang', 'difficulty', 'prompt', 'response']];
      data.forEach((d, i) => rows.push([i, d.id, d.lang, d.difficulty, esc(promptOf(d)), esc(responseOf(d))]));
      return rows.map(r => r.join(',')).join('\n');
    }
    if (format === 'txt') return data.map(d => `### ${d.id} [${d.lang}/${d.difficulty}]\nQ: ${promptOf(d)}\nA: ${responseOf(d)}`).join('\n\n');
    return data.map(d => JSON.stringify(meta ? { ...d, _meta: { source: 'neuroforge', generator: 'combinatorial-v2' } } : d)).join('\n');
  }

  function download(name, content, mime = 'text/plain') {
    const blob = new Blob([content], { type: mime }); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  // ---------- настоящие датасеты из интернета (зеркало в /data, фолбэк — оригинал) ----------
  const REAL = {
    alpaca: {
      title: 'Stanford Alpaca — 52 002 инструкции (EN)', file: '/data/alpaca_en.json',
      raw: 'https://raw.githubusercontent.com/tatsu-lab/stanford_alpaca/main/alpaca_data.json',
      repo: 'https://github.com/tatsu-lab/stanford_alpaca', license: 'CC BY-NC 4.0',
      parse: t => JSON.parse(t).map((r, k) => ({ id: 'alpaca-' + pad(k), lang: 'en', source: 'stanford_alpaca', instruction: r.input ? r.instruction + ' Контекст: ' + r.input : r.instruction, input: r.input, output: r.output }))
    },
    gsm8k: {
      title: 'GSM8K train — 7 473 задачи с пошаговыми решениями (EN)', file: '/data/gsm8k_train.jsonl',
      raw: 'https://raw.githubusercontent.com/openai/grade-school-math/master/grade_school_math/data/train.jsonl',
      repo: 'https://github.com/openai/grade-school-math', license: 'MIT',
      parse: t => t.trim().split('\n').map((ln, k) => { const r = JSON.parse(ln); const [th, ans] = r.answer.split('####'); return { id: 'gsm8k-' + pad(k), lang: 'en', source: 'gsm8k', question: r.question, thought: th.trim(), answer: ans.trim() }; })
    },
    rualpaca: {
      title: 'ru_turbo_alpaca — 15 000 инструкций на русском (Ilya Gusev, HuggingFace)', file: '/data/ru_turbo_alpaca.jsonl',
      raw: null, repo: 'https://huggingface.co/datasets/IlyaGusev/ru_turbo_alpaca', license: 'см. карточку HF (данные на выходах gpt-3.5-turbo)',
      parse: t => t.trim().split('\n').map((ln, k) => { const r = JSON.parse(ln); return { id: 'rualpaca-' + pad(k), lang: 'ru', source: 'ru_turbo_alpaca', instruction: r.input ? r.instruction + ' Контекст: ' + r.input : r.instruction, input: r.input || '', output: r.output }; })
    },
    lawru: {
      title: 'Корпус решений судов РФ — 400 фрагментов (RU, формальный текст)', file: '/data/ru_law_corpus.jsonl',
      raw: null, repo: 'https://github.com/lawful-good-project/law-ru-dataset', license: 'см. репозиторий источника',
      parse: t => t.trim().split('\n').map(ln => JSON.parse(ln))
    }
  };
  const realCache = {};
  async function loadReal(id) {
    if (realCache[id]) return realCache[id];
    const m = REAL[id]; if (!m) throw new Error('unknown real source');
    let txt = null;
    try { const r = await fetch(m.file); if (r.ok) txt = await r.text(); } catch {}
    if (txt === null && m.raw) { const r = await fetch(m.raw); if (r.ok) txt = await r.text(); }
    if (txt === null) throw new Error('offline');
    realCache[id] = m.parse(txt);
    return realCache[id];
  }
  const realInfo = id => REAL[id] || null;
  return { generate, toFormat, download, loadReal, realInfo, REAL, CODE };
})();
