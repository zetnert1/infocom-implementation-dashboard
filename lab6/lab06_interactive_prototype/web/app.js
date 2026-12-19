'use strict';

// Модель данных хранится в массиве rows. DOM — только отображение этой модели.
let rows = [];
const $ = (selector) => document.querySelector(selector);
const form = $('#request-form');
const titleInput = $('#request-title');
const authorInput = $('#request-author');
const searchInput = $('#search');
const statusFilter = $('#status-filter');
const tbody = $('#request-rows');
const resultCount = $('#result-count');
const emptyState = $('#empty-state');
const message = $('#message');
const dataSource = $('#data-source');

function normalize(value) {
  return String(value ?? '').trim().toLowerCase();
}

function showMessage(text, kind = '') {
  message.textContent = text;
  message.className = `notice${kind ? ' ' + kind : ''}`;
  message.hidden = false;
}

function hideMessage() {
  message.textContent = '';
  message.hidden = true;
  message.className = 'notice';
}

function render() {
  const query = normalize(searchInput.value);
  const status = statusFilter.value;
  const visibleRows = rows.filter((row) => {
    const matchesQuery = normalize(row.title).includes(query) ||
      normalize(row.author).includes(query);
    const matchesStatus = status === 'ALL' || row.status === status;
    return matchesQuery && matchesStatus;
  });

  // Точка останова для учебной проверки: rows.length — вся модель,
  // visibleRows.length — текущая выборка. Фильтр не удаляет элементы массива.
  console.debug('render:', { modelLength: rows.length, visibleLength: visibleRows.length });

  tbody.replaceChildren();
  visibleRows.forEach((row) => {
    const tr = document.createElement('tr');

    const idCell = document.createElement('td');
    idCell.textContent = String(row.id);

    const titleCell = document.createElement('td');
    const titleLink = document.createElement('a');
    titleLink.className = 'record-title';
    titleLink.href = `detail.html?id=${encodeURIComponent(row.id)}`;
    titleLink.textContent = row.title;
    titleCell.append(titleLink);

    const authorCell = document.createElement('td');
    authorCell.textContent = row.author;

    const statusCell = document.createElement('td');
    const statusSelect = document.createElement('select');
    statusSelect.className = 'status-select';
    statusSelect.setAttribute('aria-label', `Состояние заявки ${row.id}`);
    [['NEW', 'NEW'], ['DONE', 'DONE']].forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      option.selected = row.status === value;
      statusSelect.append(option);
    });
    statusSelect.addEventListener('change', () => changeStatus(row.id, statusSelect.value));
    statusCell.append(statusSelect);

    const dateCell = document.createElement('td');
    dateCell.textContent = row.date || '—';

    const actionsCell = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'inline-actions';
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'button small-button danger';
    deleteButton.textContent = 'Удалить';
    deleteButton.addEventListener('click', () => deleteRequest(row.id));
    actions.append(deleteButton);
    actionsCell.append(actions);

    tr.append(idCell, titleCell, authorCell, statusCell, dateCell, actionsCell);
    tbody.append(tr);
  });

  resultCount.textContent = `Показано ${visibleRows.length} из ${rows.length} заявок`;
  emptyState.hidden = visibleRows.length !== 0;
}

function nextId() {
  return rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
}

function addRequest(event) {
  event.preventDefault();
  const title = titleInput.value.trim();
  const author = authorInput.value.trim();

  if (!title || !author) {
    showMessage('Заполните тему и автора. Значения из одних пробелов не принимаются.', 'error');
    return;
  }

  rows.push({
    id: nextId(),
    title,
    author,
    status: 'NEW',
    date: new Intl.DateTimeFormat('ru-RU').format(new Date()),
    description: ''
  });
  form.reset();
  statusFilter.value = 'NEW';
  searchInput.value = '';
  hideMessage();
  render();
  showMessage('Заявка добавлена в текущую модель. После перезагрузки страницы она исчезнет.', 'success');
  titleInput.focus();
}

function changeStatus(id, status) {
  const row = rows.find((item) => item.id === id);
  if (!row || !['NEW', 'DONE'].includes(status)) return;
  row.status = status;
  render();
  showMessage(`Статус заявки №${id} изменён на ${status}.`, 'success');
}

function deleteRequest(id) {
  const row = rows.find((item) => item.id === id);
  if (!row) return;
  if (!window.confirm(`Удалить заявку №${id} «${row.title}»?`)) return;
  rows = rows.filter((item) => item.id !== id);
  render();
  showMessage(`Заявка №${id} удалена из текущей модели.`, 'success');
}

async function loadLocalJson() {
  hideMessage();
  const path = dataSource.value;
  resultCount.textContent = 'Загрузка данных…';
  try {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText || 'ошибка загрузки ресурса'}`);
    }
    const parsed = await response.json();
    if (!Array.isArray(parsed)) {
      throw new Error('Формат данных неверен: ожидался JSON-массив заявок.');
    }
    const valid = parsed.every((item) =>
      item && Number.isInteger(Number(item.id)) &&
      typeof item.title === 'string' &&
      typeof item.author === 'string' &&
      ['NEW', 'DONE'].includes(item.status)
    );
    if (!valid) {
      throw new Error('Структура JSON не соответствует контракту заявки.');
    }
    rows = parsed.map((item) => ({ ...item, id: Number(item.id) }));
    render();
    if (rows.length === 0) {
      showMessage('JSON загружен успешно, но массив пуст. Проверьте другой источник данных.', 'error');
    } else {
      showMessage(`Загружено записей: ${rows.length}.`, 'success');
    }
  } catch (error) {
    rows = [];
    render();
    showMessage(`Не удалось загрузить данные: ${error.message}`, 'error');
  }
}

async function readPublicApi() {
  hideMessage();
  try {
    const response = await fetch('https://jsonplaceholder.typicode.com/posts/1');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const post = await response.json();
    // Внешний API возвращает объект post с userId/title/body,
    // а локальный контракт заявки использует массив объектов с id/title/author/status.
    showMessage(
      `Публичный API прочитан. Получен объект: id=${post.id}, userId=${post.userId}. ` +
      `Формат API — один объект публикации (title/body), локальный формат — массив заявок ` +
      `(id/title/author/status). Это отдельный демонстрационный источник; для учебной сдачи ` +
      `согласуйте API с преподавателем.`,
      'success'
    );
  } catch (error) {
    showMessage(`Ошибка чтения публичного API: ${error.message}. Проверьте подключение и доступность API.`, 'error');
  }
}

form.addEventListener('submit', addRequest);
searchInput.addEventListener('input', render);
statusFilter.addEventListener('change', render);
$('#reload-data').addEventListener('click', loadLocalJson);
$('#api-demo').addEventListener('click', readPublicApi);

loadLocalJson();
