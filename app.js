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
const events = [];
window.demoEvents = events;

function track(name) {
  events.push({ name, at: Date.now() });
}

function escapeHTML(value) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function render(query = '') {
  const filtered = messages.filter((message) => `${message.sender} ${message.subject} ${message.snippet}`.toLocaleLowerCase('ru').includes(query.toLocaleLowerCase('ru')));
  $('mail-list').innerHTML = filtered.map((message) => {
    let html = template;
    const values = { sender: message.sender, subject: message.subject, snippet: message.snippet, time: message.time, initial: message.sender[0] };
    for (const [key, value] of Object.entries(values)) html = html.replaceAll(`{{${key}}}`, escapeHTML(value));
    return html.replace('href="#letter"', `href="#letter-${message.id}" data-message="${message.id}"`);
  }).join('');
  $('empty').hidden = filtered.length !== 0;
}

function hideMascot() {
  $('mascot-dock').hidden = true;
  document.body.style.setProperty('--demo-dock-height', '0px');
}

function showMascot(force = false) {
  if (route !== 'inbox' || (!force && dismissed) || window.innerHeight < 440 || !$('ad-overlay').hidden || $('search-form').hidden === false) return;
  $('mascot-dock').hidden = false;
  document.body.style.setProperty('--demo-dock-height', '104px');
  track('mascot_impression');
}

function scheduleMascot() {
  clearTimeout(revealTimer);
  if (!dismissed && route === 'inbox') revealTimer = setTimeout(() => showMascot(), 3000);
}

function closeSheet() {
  if ($('ad-overlay').hidden) return;
  $('ad-overlay').hidden = true;
  root.inert = false;
  $('footer').inert = false;
  track('offer_closed');
  if (route === 'inbox' && !dismissed) showMascot();
  (sheetReturnFocus || $('replay')).focus({ preventScroll: true });
}

function openSheet() {
  sheetReturnFocus = document.activeElement;
  $('offer-result').hidden = true;
  $('ad-overlay').hidden = false;
  root.inert = true;
  $('footer').inert = true;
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
  root.scrollTop = 0;
  scheduleMascot();
}

$('mail-list').addEventListener('click', (event) => {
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
$('replay').addEventListener('click', () => {
  if (route !== 'inbox') showInbox();
  $('search-form').hidden = true;
  dismissed = false;
  clearTimeout(revealTimer);
  showMascot(true);
});
$('dismiss-cat').addEventListener('click', () => {
  dismissed = true;
  clearTimeout(revealTimer);
  hideMascot();
  track('mascot_dismissed');
  $('replay').focus({ preventScroll: true });
});
$('mascot').addEventListener('click', openSheet);
$('dismiss-sheet').addEventListener('click', closeSheet);
$('ad-scrim').addEventListener('click', closeSheet);
$('offer').addEventListener('click', () => {
  $('offer-result').hidden = false;
  track('advertiser_click_simulated');
});
$('search-toggle').addEventListener('click', () => {
  if (route !== 'inbox') showInbox();
  $('search-form').hidden = !$('search-form').hidden;
  hideMascot();
  clearTimeout(revealTimer);
  if (!$('search-form').hidden) $('search').focus();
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
  $('compose-dialog').showModal();
});
function closeCompose() {
  $('compose-dialog').close();
  route = composePreviousRoute;
  scheduleMascot();
}
$('cancel-compose').addEventListener('click', closeCompose);
$('compose-dialog').addEventListener('cancel', () => { route = composePreviousRoute; scheduleMascot(); });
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
render();
scheduleMascot();
