// Статические проверки landing.html. Запуск: node tests/check-landing.mjs
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

if (!existsSync(new URL('landing.html', root))) {
  console.log('FAIL setup: landing.html не найден');
  process.exit(1);
}

const html = read('landing.html');
const content = read('CONTENT.md');
const style = (html.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
const squash = (s) => s.replace(/\s+/g, ' ').trim();
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»');
const text = squash(decode(
  html.replace(/<style>[\s\S]*?<\/style>/g, ' ')
      .replace(/<script>[\s\S]*?<\/script>/g, ' ')
      .replace(/<(br|\/p|\/li|\/div|\/h\d|\/summary|\/button|\/a|\/span|\/b|\/mark|\/strong)[^>]*>/g, (m) => m.startsWith('</b') || m.startsWith('</mark') || m.startsWith('</strong') || m.startsWith('</span') ? m : ' ' + m)
      .replace(/<[^>]+>/g, '')
));
const textJoined = squash(decode(html.replace(/<style>[\s\S]*?<\/style>/g, ' ').replace(/<script>[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, '')));
const has = (s) => text.includes(squash(s)) || textJoined.includes(squash(s)) || textJoined.replace(/ /g, '').includes(squash(s).replace(/ /g, ''));

const checks = [];
const check = (name, fn) => checks.push([name, fn]);
const need = (cond, msg) => { if (!cond) throw new Error(msg); };
const needAll = (list) => { const miss = list.filter((s) => !has(s)); need(!miss.length, 'нет текста: ' + miss.map((m) => `«${m}»`).join(', ')); };

// Task 1
check('checkNoExternalScripts', () => need(!/<script[^>]+src=/i.test(html), 'есть <script src>'));
check('checkSingleFont', () => {
  const bad = [...style.matchAll(/font-family\s*:\s*([^;}]+)/g)].map((m) => m[1]).filter((f) => !/Unbounded|inherit/.test(f));
  need(!bad.length, 'чужие font-family: ' + bad.join(' | '));
});
check('checkButtonColors', () => {
  const rule = (style.match(/\.btn\s*\{([^}]*)\}/) || [, ''])[1];
  need(/background\s*:\s*(var\(--accent\)|#ff6a13)/i.test(rule), '.btn без оранжевого фона');
  need(/(^|;|\s)color\s*:\s*#fff(fff)?\b/i.test(rule), '.btn без белого текста');
});
check('checkFallbacks', () => {
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const bad = imgs.filter((t) => !/gleb-full-reference\.png/.test(t) && !/data-fallback=/.test(t));
  need(!bad.length, 'img без data-fallback: ' + bad.length);
});
check('checkMinFontSize', () => {
  const s = style.replace(/clamp\([^)]*\)/g, '');
  const bad = [...s.matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/g)].filter((m) => +m[1] < 15);
  need(!bad.length, 'font-size < 15px: ' + bad.map((m) => m[0]).join(', '));
});

// Task 2
check('checkHeroCopy', () => needAll(['Профориентация на сайте колледжа за 5 минут', 'Подросток проходит тест и сразу видит подходящие специальности вашего колледжа. По желанию сделаем колледжу своего маскота.', 'Глеб, маскот колледжа СИЭУиП', 'Обсудить подключение']));
check('checkNavAnchors', () => ['#how', '#parents', '#case', '#price', '#faq', '#contact'].forEach((a) => need(html.includes(`href="${a}"`), 'нет ссылки ' + a)));
check('checkHeroAssets', () => {
  need((html.match(/class="orbit-card/g) || []).length === 8, 'нужно 8 .orbit-card');
  need((html.match(/class="hero-mascot/g) || []).length === 3, 'нужно 3 .hero-mascot');
  need(/class="hero-gleb/.test(html), 'нет .hero-gleb');
});
check('checkReducedMotion', () => need(/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(style), 'нет reduced-motion'));

// Task 3
check('checkDemoCopy', () => needAll(['Интересы', '3 из 12', 'Нравится такое?', 'Снять и смонтировать видео', 'Собрать компьютер своими руками', 'Какие предметы тебе нравятся?', 'Математика', 'Информатика', 'Физика', 'Химия', 'Биология', 'Литература', 'История', 'ИЗО / черчение', 'Музыка', 'Технология', 'Расскажи, чем любишь заниматься?', 'Говори, я слушаю', 'Творец', 'Графический дизайнер', '72%', 'Дизайн интерьера', '68%', 'Индустрия красоты', '61%', 'Пример результата', 'Листает 12 карточек: «Не моё», «?» или «Нравится».', '2 минуты', 'Творить', 'Делать руками']));
check('checkNowrap', () => {
  const rule = (style.match(/\.swipe-btn\s*\{([^}]*)\}/) || [, ''])[1];
  need(/white-space\s*:\s*nowrap/.test(rule), '.swipe-btn без nowrap');
  need(/class="swipe-btn[^"]*"[^>]*>\s*Не моё\?/.test(html), '«Не моё?» не в .swipe-btn');
  need(/class="swipe-btn[^"]*"[^>]*>\s*Нравится/.test(html), '«Нравится» не в .swipe-btn');
});

// Task 4
check('checkDayCopy', () => needAll(['Один день в профессии', 'После теста подросток смотрит, как проходит рабочий день. Нажмите на карточку.']));
check('checkDialog', () => need(/<dialog\b/.test(html), 'нет <dialog>'));

// Task 5
check('checkParentsCopy', () => needAll(['Родители получают план поступления', 'После теста семья видит, что делать по месяцам: от дня открытых дверей до подачи документов. День открытых дверей добавляется в календарь в один клик, план можно скачать в PDF.', 'План поступления', 'PDF', 'Окт', 'День открытых дверей', 'Прийти вместе и увидеть, где проходят занятия', 'Ноя', 'Попробовать профессию', 'Профпроба в колледже', 'Фев', 'Средний балл аттестата', 'По нему зачисляют на многие специальности', 'Апр', 'Документы', 'Паспорт, аттестат, фото, справка', 'Май', 'Подача документов', 'Даты уточняет приёмная комиссия', 'Добавить в календарь']));
check('checkCaseCopy', () => {
  needAll(['Уже работает в СИЭУиП', 'Профориентация с лисом Глебом работает на сайте колледжа СИЭУиП в Сургуте. На экране настоящий результат теста.']);
  need(html.includes('alt="Глеб показывает на телефоне настоящий результат теста: профтип Творец и специальность Графический дизайнер"'), 'alt gleb-phone не дословный');
});

// Task 6
check('checkPriceCopy', () => needAll(['Цена', 'Профориентация', '150 000 ₽', 'подключение, затем', '10 000 ₽ в месяц', 'Тест на сайте колледжа', 'Подбор по вашим специальностям', 'Ролики «Один день в профессии»', 'План для родителей', 'Первый год 270 000 ₽, в пределах прямой закупки по 44-ФЗ', 'По желанию', 'Свой маскот колледжа', '3D-персонаж с голосом, как лис Глеб в СИЭУиП. Ведёт тест и встречает абитуриентов на сайте.', 'Цена по запросу']));
check('checkFaq', () => {
  need((html.match(/<details\b/g) || []).length === 4, 'нужно 4 <details>');
  needAll(['Обязательно ли делать маскота?', 'Нет. Профориентация работает и без него. Маскот делаем, если колледж захочет.', 'Подойдёт нашим специальностям?', 'Да. Тест подбирает специальности из списка вашего колледжа и объясняет, почему они подходят.', 'Что с персональными данными?', 'Работаем по 152-ФЗ. Условия прописываем в договоре с колледжем до запуска: тест проходят и школьники.', 'Нужна ли подростку регистрация?', 'Нет. Тест открывается на сайте колледжа и проходится сразу.']);
});
check('checkContact', () => {
  need(/<a[^>]*href="https:\/\/t\.me\/dankoniaa"[^>]*rel="noopener"/.test(html), 'нет ссылки Telegram с rel=noopener');
  need(/<a[^>]*class="btn btn--light[^"]*"[^>]*href="https:\/\/t\.me\/dankoniaa"|<a[^>]*href="https:\/\/t\.me\/dankoniaa"[^>]*class="btn btn--light/.test(html), 'кнопка Telegram не .btn--light');
  needAll(['Покажем, как это работает, на примере вашего колледжа', 'Написать в Telegram', 'Денис Сакирбаев, @dankoniaa']);
});
check('checkFooter', () => needAll(['Среда, ИИ-платформа для колледжей', 'Сургут']));

// Task 7
check('checkAllContentText', () => {
  const lines = content
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '\n')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1\n')
    .replace(/\*\*/g, '')
    .split('\n')
    .map((l) => squash(l.replace(/^#+\s*/, '').replace(/^\d+\.\s*/, '').replace(/^-\s*/, '')))
    .filter((l) => l.length >= 6);
  const miss = lines.filter((l) => !has(l));
  need(!miss.length, 'нет строк CONTENT.md:\n   ' + miss.join('\n   '));
});

// Final review fixes
const script = (html.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/) || [, ''])[1];
check('checkSwipeSecondCardFlies', () => {
  const p = style.indexOf('.swipe-card.promote'), f = style.indexOf('.swipe-card.fly-left');
  need(p !== -1 && f !== -1 && p < f, '.promote должен стоять до .fly-* (иначе 2-я карточка не улетает)');
});
check('checkOrbitDepthLayers', () => {
  need(/class="orbit orbit--back"/.test(html) && /class="orbit orbit--front"/.test(html), 'нужны слои .orbit--back и .orbit--front');
  need(/\.orbit--front\s*\{[^}]*z-index\s*:\s*3/.test(style), '.orbit--front должен быть выше .hero-duo (z-index:3)');
});
check('checkFontNonBlocking', () => {
  need(!/<link[^>]*href="https:\/\/fonts\.googleapis\.com\/css2[^"]*"[^>]*rel="stylesheet"/.test(html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')),'Google Fonts подключён блокирующим stylesheet');
  need(/rel="preload"[^>]*as="style"[^>]*onload=/.test(html) && /<noscript>[\s\S]*fonts\.googleapis/.test(html), 'нужен preload+onload и noscript');
});
check('checkDemoStopsOnTouch', () => need(/demo-phone[\s\S]{0,200}pointerdown/.test(script) || /phone\.addEventListener\('pointerdown'/.test(script), 'тап по телефону должен останавливать автоплей'));
check('checkDemoSwipeGesture', () => need(/stack\.addEventListener\('pointerup'/.test(script), 'нет свайп-жеста на .swipe-stack'));
check('checkNarrowButtonsWrap', () => need(/@media\s*\(max-width:\s*480px\)\s*\{[^@]*\.btn\s*\{[^}]*white-space\s*:\s*normal/.test(style), 'на ≤480px .btn должен переноситься'));
check('checkLazyNotSwapped', () => need(/img\.loading\s*!==\s*'lazy'/.test(script), 'синхронная проверка ломает lazy-картинки'));

let failed = 0;
for (const [name, fn] of checks) {
  try { fn(); console.log('PASS', name); }
  catch (e) { failed++; console.log('FAIL', name + ':', e.message); }
}
console.log(`\n${checks.length - failed}/${checks.length} passed`);
process.exit(failed ? 1 : 0);
