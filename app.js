'use strict';

const messages = [
  ['Команда проекта', 'Материалы к пятничной встрече', 'Презентация и повестка готовы. Посмотрите перед встречей.', '12:40'],
  ['Книжный клуб', 'Выбрали книгу на декабрь', 'На следующей встрече обсудим новый роман и планы клуба.', '12:15'],
  ['Городские события', 'Ваш билет на выставку', 'Сохраните письмо. Выставка открыта с 10:00 до 20:00.', '11:56'],
  ['Онлайн-курс', 'Открыт новый урок', 'В личном кабинете появилась следующая тема.', '11:30'],
  ['Дизайн-команда', 'Комментарии к прототипу', 'Собрали предложения по навигации и подписям кнопок.', '10:48'],
  ['Библиотека', 'Напоминание о книгах', 'Проверьте срок возврата в читательском кабинете.', '10:05'],
  ['Мастерская', 'Запись подтверждена', 'Ждём вас в субботу. Все материалы будут на месте.', '09:42'],
  ['Путешествия', 'Маршрут выходного дня', 'Идеи прогулок и интересные места рядом с городом.', '09:10'],
  ['Спортивный клуб', 'Расписание занятий', 'Обновили расписание тренировок на следующую неделю.', 'Вчера'],
  ['Магазин для дома', 'Ваш заказ собран', 'Уведомим, когда он поступит в пункт выдачи.', 'Вчера'],
  ['Кинотеатр', 'Билеты в вашем кабинете', 'Хорошего просмотра! Пожалуйста, приходите заранее.', 'Вчера'],
  ['Лера · демо', 'Идеи для выходных', 'Может, выберемся на прогулку? Посмотри подборку маршрутов.', 'Вчера'],
  ['Музыкальная студия', 'Репетиция в четверг', 'Подтверждаем время. До встречи в студии.', 'Ср'],
  ['Образовательный проект', 'Спасибо за участие', 'Запись встречи уже доступна. Присылайте вопросы.', 'Ср'],
  ['Фото-клуб', 'Подборка снимков недели', 'Работы участников и новая тема фотопрогулки.', 'Вт'],
  ['Служба доставки', 'Заказ получен', 'Спасибо! Электронный чек доступен в кабинете.', 'Вт'],
  ['Новый проект', 'Знакомство с командой', 'Собрали короткое описание проекта и контакты участников.', 'Пн'],
  ['Городской парк', 'Афиша на выходные', 'Прогулки, открытые лекции и встречи в парке.', 'Пн'],
].map(([sender, subject, snippet, time], id) => ({ id, sender, subject, snippet, time, starred: false }));

const $ = (id) => document.getElementById(id);
const root = $('demo-root');
const template = $('row-template').innerHTML;
let route = 'inbox';
let composePreviousRoute = 'inbox';
let dismissed = false;
let sheetReturnFocus = null;
let gestureY = null;
let revealTimer;
const scenarioNames = new Set(['all', 'infeed', 'mascot', 'overlay', 'unstick']);
const initialParameters = new URLSearchParams(location.search);
let scenario = scenarioNames.has(initialParameters.get('scenario')) ? initialParameters.get('scenario') : 'all';
let variant = initialParameters.get('variant') === 'before' ? 'before' : 'after';
let billboardDismissed = false;
let infeedDismissed = false;
let entryReturnFocus = null;
const events = [];
window.demoEvents = events;

function track(name) {
  events.push({ name, at: Date.now() });
}

function escapeHTML(value) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function configuration() {
  const proposed = variant === 'after';
  const options = {
    all: { sticky: !proposed, entry: !proposed, infeed: proposed ? 6 : 0, mascot: proposed, billboard: true },
    infeed: { sticky: true, entry: false, infeed: proposed ? 6 : 0, mascot: false, billboard: true },
    mascot: { sticky: false, entry: false, infeed: 0, mascot: proposed, billboard: false },
    overlay: { sticky: true, entry: !proposed, infeed: proposed ? 3 : 0, mascot: false, billboard: true },
    unstick: { sticky: !proposed, entry: false, infeed: 0, mascot: false, billboard: true },
  };
  return options[scenario];
}

function infeedMarkup(position) {
  return `<section id="infeed-ad" class="infeed-ad vkuiCard vkuiCard--mode-outline" aria-label="Нативная реклама после ${position}-го письма"><span class="vkuiTypography vkuiCaption vkuiCaption--level-1">Реклама · демо</span><button class="close-infeed vkuiIconButton" type="button" aria-label="Закрыть нативную рекламу">×</button><strong class="ad-copy vkuiTypography vkuiHeadline">Найдите идею для выходных</strong><p class="vkuiTypography vkuiFootnote">Встроенное предложение в списке писем</p><button class="open-infeed vkuiButton vkuiButton--mode-secondary vkuiButton--appearance-accent vkuiButton--size-l" type="button"><span class="vkuiButton__in"><span class="vkuiButton__content">Подробнее</span></span></button></section>`;
}

function render(query = '') {
  const config = configuration();
  const filtered = messages.filter((message) => `${message.sender} ${message.subject} ${message.snippet}`.toLocaleLowerCase('ru').includes(query.toLocaleLowerCase('ru')));
  $('mail-list').innerHTML = filtered.map((message, index) => {
    let html = template;
    const values = { sender: message.sender, subject: message.subject, snippet: message.snippet, time: message.time, initial: message.sender[0] };
    for (const [key, value] of Object.entries(values)) html = html.replaceAll(`{{${key}}}`, escapeHTML(value));
    const mail = html.replace('href="#letter"', `href="#letter-${message.id}" data-message="${message.id}"`);
    const insertAd = $('search-form').hidden && !infeedDismissed && config.infeed === index + 1;
    return mail + (insertAd ? infeedMarkup(config.infeed) : '');
  }).join('');
  $('empty').hidden = filtered.length !== 0;
}

function updateBillboard() {
  const config = configuration();
  $('billboard').hidden = !config.billboard || billboardDismissed || route !== 'inbox';
  $('billboard').classList.toggle('is-sticky', config.sticky);
}

function updateScenarioDescription() {
  const proposed = variant === 'after';
  const descriptions = {
    all: proposed ? 'Общая сетка: оверлей заменён одной вставкой после 6-го письма, билборд уходит при прокрутке, котик появляется слева снизу.' : 'Текущая сетка: входной оверлей и закреплённый верхний баннер. Закройте оверлей, чтобы просмотреть список.',
    infeed: proposed ? 'Новый нативный баннер после 6-го письма. Прокрутите список или нажмите «К вставке».' : 'Сравнение без нативной вставки. Верхний баннер закреплён в обоих вариантах этого теста.',
    mascot: proposed ? 'Котик слева снизу над навигацией. По нажатию раскрывается оффер; крестик закрывает персонажа. Показан сеанс без билборда.' : 'Тот же сеанс без персонажа и без билборда. Таргетинг в демо условный: предложение для владельца кошки.',
    overlay: proposed ? 'Входной оверлей заменён нативным баннером после 3-го письма. Верхний билборд сохраняется.' : 'При входе оверлей перекрывает письма. Его можно закрыть сразу, затем посмотреть список.',
    unstick: proposed ? 'Билборд уходит вместе со списком. Проверьте прокрутку и поиск: верхняя часть выдачи освобождается.' : 'Билборд остаётся под шапкой при прокрутке списка и поисковой выдачи.',
  };
  $('scenario-description').textContent = descriptions[scenario];
  for (const option of ['before', 'after']) {
    const button = $(`variant-${option}`);
    button.setAttribute('aria-pressed', String(option === variant));
    button.classList.toggle('vkuiButton--mode-primary', option === variant);
    button.classList.toggle('vkuiButton--mode-secondary', option !== variant);
  }
  const replayLabel = configuration().mascot ? 'Показать котика' : configuration().entry ? 'Повторить вход' : configuration().infeed ? 'К вставке' : 'Прокрутить список';
  $('replay').querySelector('.vkuiButton__content').textContent = replayLabel;
}

function setBackgroundInert(inert) {
  root.inert = inert;
  $('footer').inert = inert;
  $('scenario-panel').inert = inert;
}

function closeEntry(restoreFocus = true) {
  if ($('entry-overlay').hidden) return;
  $('entry-overlay').hidden = true;
  setBackgroundInert(false);
  track('entry_overlay_closed');
  if (restoreFocus) (entryReturnFocus || $('replay')).focus({ preventScroll: true });
}

function openEntry() {
  hideMascot();
  entryReturnFocus = document.activeElement;
  $('entry-result').hidden = true;
  $('entry-overlay').hidden = false;
  setBackgroundInert(true);
  $('entry-close').focus();
  track('entry_overlay_impression');
}

function applyScenario() {
  closeEntry(false);
  closeSheet(false);
  if ($('compose-dialog').open) $('compose-dialog').close();
  dismissed = false;
  billboardDismissed = false;
  infeedDismissed = false;
  hideMascot();
  $('scenario').value = scenario;
  updateScenarioDescription();
  showInbox();
  const url = new URL(location.href);
  url.searchParams.set('scenario', scenario);
  url.searchParams.set('variant', variant);
  history.replaceState(null, '', url);
  if (configuration().entry) openEntry();
  track(`scenario_${scenario}_${variant}`);
}

function hideMascot() {
  $('mascot-dock').hidden = true;
  document.body.style.setProperty('--demo-dock-height', '0px');
}

function showMascot(force = false) {
  if (!configuration().mascot || route !== 'inbox' || (!force && dismissed) || window.innerHeight < 600 || !$('ad-overlay').hidden || !$('entry-overlay').hidden || $('search-form').hidden === false) return;
  if (!$('mascot-dock').hidden) return;
  $('mascot-dock').hidden = false;
  document.body.style.setProperty('--demo-dock-height', '104px');
  track('mascot_impression');
}

function scheduleMascot() {
  clearTimeout(revealTimer);
  if (configuration().mascot && !dismissed && route === 'inbox') revealTimer = setTimeout(() => showMascot(), 3000);
}

function closeSheet(restoreFocus = true) {
  if ($('ad-overlay').hidden) return;
  $('ad-overlay').hidden = true;
  setBackgroundInert(false);
  track('offer_closed');
  if (route === 'inbox' && !dismissed) showMascot();
  if (restoreFocus) (sheetReturnFocus || $('replay')).focus({ preventScroll: true });
}

function openSheet(kind = 'mascot') {
  sheetReturnFocus = document.activeElement;
  $('offer-result').hidden = true;
  $('ad-overlay').hidden = false;
  setBackgroundInert(true);
  const copy = kind === 'mascot' ? ['Порадуйте своего котика', 'Влажный корм для кошек. Пример персонального предложения для владельцев питомцев.'] : ['Идеи для вашего дня', 'Демонстрационное предложение рекламодателя. Все данные и действия в этом прототипе условные.'];
  $('ad-title').textContent = copy[0];
  $('ad-sheet').querySelector('p.vkuiText').textContent = copy[1];
  hideMascot();
  $('dismiss-sheet').focus();
  track('offer_opened');
}

function showInbox() {
  closeSheet();
  route = 'inbox';
  $('letter').hidden = true;
  $('mail-list').hidden = false;
  $('search-form').hidden = true;
  $('search').value = '';
  document.querySelector('.webview-mobile-header__folder-name').textContent = 'Входящие';
  render();
  updateBillboard();
  root.scrollTop = 0;
  scheduleMascot();
}

$('mail-list').addEventListener('click', (event) => {
  if (event.target.closest('.close-infeed')) {
    infeedDismissed = true;
    $('infeed-ad').remove();
    track('infeed_dismissed');
    return;
  }
  if (event.target.closest('.open-infeed')) {
    openSheet('infeed');
    return;
  }
  const row = event.target.closest('[data-message]');
  if (!row) return;
  event.preventDefault();
  const message = messages.find((item) => item.id === Number(row.dataset.message));
  if (event.target.closest('button')) {
    message.starred = !message.starred;
    const star = event.target.closest('button');
    star.setAttribute('aria-pressed', String(message.starred));
    star.title = message.starred ? 'Помечено' : 'Пометить';
    return;
  }
  route = 'letter';
  updateBillboard();
  clearTimeout(revealTimer);
  hideMascot();
  $('mail-list').hidden = true;
  $('search-form').hidden = true;
  $('empty').hidden = true;
  $('letter').hidden = false;
  $('letter-subject').textContent = message.subject;
  $('letter-sender').textContent = `${message.sender} · ${message.time}`;
  $('letter-body').replaceChildren();
  for (const content of [message.snippet, 'Это вымышленное письмо для проверки интерактивного прототипа Почты. Здесь можно открыть письмо, вернуться к списку и посмотреть рекламное предложение.', 'Хорошего дня!']) {
    const paragraph = document.createElement('p');
    paragraph.textContent = content;
    $('letter-body').append(paragraph);
  }
  root.scrollTop = 0;
  $('back').focus();
  track('letter_opened');
});

$('back').addEventListener('click', showInbox);
$('inbox').addEventListener('click', showInbox);
for (const id of ['inbox', 'compose']) {
  $(id).addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); $(id).click(); }
  });
}
$('replay').addEventListener('click', () => {
  if (route !== 'inbox') showInbox();
  $('search-form').hidden = true;
  $('search').value = '';
  render();
  updateBillboard();
  dismissed = false;
  clearTimeout(revealTimer);
  const config = configuration();
  if (config.entry) openEntry();
  else if (config.mascot) showMascot(true);
  else if (config.infeed) {
    infeedDismissed = false;
    render();
    $('infeed-ad')?.scrollIntoView({ block: 'center', behavior: 'instant' });
  } else root.scrollTop = root.scrollTop > 100 ? 0 : 500;
});
$('dismiss-cat').addEventListener('click', () => {
  dismissed = true;
  clearTimeout(revealTimer);
  hideMascot();
  track('mascot_dismissed');
  $('replay').focus({ preventScroll: true });
});
$('mascot').addEventListener('click', () => openSheet('mascot'));
$('dismiss-sheet').addEventListener('click', () => closeSheet());
$('ad-scrim').addEventListener('click', () => closeSheet());
$('offer').addEventListener('click', () => {
  $('offer-result').hidden = false;
  track('advertiser_click_simulated');
});
$('search-toggle').addEventListener('click', () => {
  if (route !== 'inbox') showInbox();
  $('search-form').hidden = !$('search-form').hidden;
  hideMascot();
  clearTimeout(revealTimer);
  if (!$('search-form').hidden) { render(); $('search').focus(); }
  else { $('search').value = ''; render(); scheduleMascot(); }
});
$('search-toggle').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); $('search-toggle').click(); }
});
$('search-form').addEventListener('submit', (event) => event.preventDefault());
$('search').addEventListener('input', () => render($('search').value));
$('compose').addEventListener('click', () => {
  clearTimeout(revealTimer);
  hideMascot();
  composePreviousRoute = route;
  route = 'compose';
  updateBillboard();
  $('compose-dialog').showModal();
});
function closeCompose() {
  $('compose-dialog').close();
  route = composePreviousRoute;
  updateBillboard();
  scheduleMascot();
}
$('cancel-compose').addEventListener('click', closeCompose);
$('compose-dialog').addEventListener('cancel', () => { route = composePreviousRoute; updateBillboard(); scheduleMascot(); });
$('send').type = 'submit';
$('compose-form').addEventListener('submit', (event) => {
  event.preventDefault();
  messages.unshift({ id: messages.length, sender: 'Вы · демо', subject: $('compose-subject').value, snippet: 'Демо-письмо сохранено в этой вкладке.', time: 'Сейчас', starred: false });
  $('compose-form').reset();
  closeCompose();
  showInbox();
});
root.addEventListener('scroll', () => { if (root.scrollTop > 180 && $('mascot-dock').hidden) showMascot(); }, { passive: true });
window.addEventListener('resize', () => { if (window.innerHeight < 440) hideMascot(); });
$('ad-sheet').addEventListener('pointerdown', (event) => { gestureY = event.clientY; });
$('ad-sheet').addEventListener('pointerup', (event) => {
  if (gestureY !== null && event.clientY - gestureY > 90 && $('ad-sheet').scrollTop === 0) closeSheet();
  gestureY = null;
});
document.addEventListener('keydown', (event) => {
  if (!$('entry-overlay').hidden) {
    if (event.key === 'Escape') closeEntry();
    if (event.key === 'Tab') {
      const first = $('entry-close');
      const last = $('entry-offer');
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    return;
  }
  if ($('ad-overlay').hidden) return;
  if (event.key === 'Escape') closeSheet();
  if (event.key === 'Tab') {
    const focusable = [...$('ad-sheet').querySelectorAll('button')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
$('scenario').addEventListener('change', () => { scenario = $('scenario').value; applyScenario(); });
$('variant-before').addEventListener('click', () => { variant = 'before'; applyScenario(); });
$('variant-after').addEventListener('click', () => { variant = 'after'; applyScenario(); });
$('billboard-close').addEventListener('click', () => { billboardDismissed = true; updateBillboard(); track('billboard_dismissed'); });
$('billboard').addEventListener('click', (event) => { if (!event.target.closest('button')) openSheet('billboard'); });
$('entry-close').addEventListener('click', () => closeEntry());
$('entry-scrim').addEventListener('click', () => closeEntry());
$('entry-offer').addEventListener('click', () => { $('entry-result').hidden = false; track('entry_advertiser_click_simulated'); });
const measureLayout = () => {
  document.body.style.setProperty('--demo-panel-height', `${$('scenario-panel').getBoundingClientRect().height}px`);
  root.style.setProperty('--demo-header-height', `${document.querySelector('.webview-mobile-header').getBoundingClientRect().height}px`);
};
new ResizeObserver(measureLayout).observe($('scenario-panel'));
new ResizeObserver(measureLayout).observe(document.querySelector('.webview-mobile-header'));
measureLayout();
applyScenario();
