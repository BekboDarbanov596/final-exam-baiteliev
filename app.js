'use strict';

const form = document.querySelector('#outage-form');
const submitButton = document.querySelector('#submit-report');
const formMessage = document.querySelector('#form-message');
const boardStatus = document.querySelector('#board-status');
const activity = document.querySelector('#activity');
const reportList = document.querySelector('#report-list');
const retry = document.querySelector('#retry');
const ranking = document.querySelector('#village-ranking');
const rankingState = document.querySelector('#ranking-state');
const reportCount = document.querySelector('#report-count');
const urgentCount = document.querySelector('#urgent-count');
const hoursCount = document.querySelector('#hours-count');

const localStorageKey = 'jaryqoff-reports-v1';
const hoursFormat = new Intl.NumberFormat('en', { maximumSignificantDigits: 12 });
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Bishkek',
});

let reports = [];

function addOptions(select, values) {
  for (const value of values) select.add(new Option(value, value));
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function readLocalReports() {
  const stored = JSON.parse(localStorage.getItem(localStorageKey) ?? '[]');
  if (!Array.isArray(stored)) throw new Error('Invalid local reports');
  return stored;
}

const reportStore = {
  async list() {
    return readLocalReports();
  },
  async save(outage) {
    const report = { ...outage, created_at: new Date().toISOString() };
    localStorage.setItem(localStorageKey, JSON.stringify([report, ...readLocalReports()]));
    return report;
  },
};

function showValidationErrors(errors = {}) {
  for (const name of ['district', 'type', 'hours']) {
    const field = form.elements.namedItem(name);
    const error = document.querySelector(`#${name}-error`);
    error.textContent = errors[name] ?? '';
    error.hidden = !errors[name];
    if (errors[name]) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }
}

function showFormMessage(text, kind = '') {
  formMessage.textContent = text;
  formMessage.className = `form-message ${kind}`.trimEnd();
}

function renderReport(report) {
  const urgent = JaryqLogic.isUrgent(report);
  const item = element('li', 'report-item');
  const group = element('div', 'report-main');
  const details = [report.type, `${hoursFormat.format(report.hours)} h`];
  if (report.is_priority_site) details.push('Hospital or school');
  group.append(
    element('strong', 'report-village', report.district),
    element('span', 'report-detail', details.join(' · ')),
  );

  const meta = element('div', 'report-meta');
  const time = element('time', 'report-time', dateFormat.format(new Date(report.created_at)));
  time.dateTime = report.created_at;
  meta.append(element('span', urgent ? 'badge urgent' : 'badge normal', urgent ? 'Urgent' : 'Normal'), time);
  item.append(group, meta);
  return item;
}

function renderRanking(totals) {
  const maximum = totals[0]?.hours ?? 0;
  const rows = totals.map(({ district, hours }) => {
    const item = element('li', 'ranking-row');
    const header = element('div', 'ranking-label');
    header.append(element('strong', '', district), element('span', '', `${hoursFormat.format(hours)} h`));
    const track = element('div', 'ranking-track');
    track.setAttribute('aria-hidden', 'true');
    const bar = element('div', 'ranking-bar');
    bar.style.width = maximum ? `${(hours / maximum) * 100}%` : '0%';
    track.append(bar);
    item.append(header, track);
    return item;
  });
  ranking.replaceChildren(...rows);
  ranking.hidden = rows.length === 0;
  rankingState.hidden = rows.length > 0;
}

function renderReports() {
  const totals = JaryqLogic.totalsByDistrict(reports);
  reportCount.textContent = hoursFormat.format(reports.length);
  urgentCount.textContent = hoursFormat.format(reports.filter(JaryqLogic.isUrgent).length);
  hoursCount.textContent = hoursFormat.format(totals.reduce((sum, district) => sum + district.hours, 0));
  rankingState.textContent = 'Village totals appear here when reports are available.';
  renderRanking(totals);
  reportList.replaceChildren(...reports.map(renderReport));
  reportList.hidden = reports.length === 0;
  boardStatus.hidden = reports.length > 0;
  boardStatus.classList.remove('error');
  boardStatus.textContent = reports.length ? '' : 'No outages reported yet.';
}

async function loadReports() {
  activity.setAttribute('aria-busy', 'true');
  boardStatus.hidden = false;
  boardStatus.classList.remove('error');
  boardStatus.textContent = 'Loading reports…';
  rankingState.textContent = 'Loading village totals…';
  retry.hidden = true;
  submitButton.disabled = true;

  try {
    reports = await reportStore.list();
    renderReports();
  } catch {
    boardStatus.textContent = 'Could not load reports. Try again.';
    rankingState.textContent = 'Village totals could not be loaded.';
    boardStatus.classList.add('error');
    retry.hidden = false;
  } finally {
    submitButton.disabled = false;
    activity.setAttribute('aria-busy', 'false');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;
  showFormMessage('');
  const data = new FormData(form);
  const { errors, outage } = JaryqLogic.validateOutage({
    district: data.get('district'),
    type: data.get('type'),
    hours: data.get('hours'),
    is_priority_site: data.has('priority'),
  });
  showValidationErrors(errors);

  if (errors) {
    form.elements.namedItem(Object.keys(errors)[0]).focus();
    return;
  }

  submitButton.disabled = true;
  showFormMessage('Saving report…');
  try {
    await reportStore.save(outage);
    form.reset();
    showFormMessage('Report submitted.', 'success');
    await loadReports();
  } catch {
    showFormMessage('Could not save the report. Try again.', 'error');
  } finally {
    submitButton.disabled = false;
  }
});

addOptions(form.elements.namedItem('district'), JaryqLogic.districts);
addOptions(form.elements.namedItem('type'), JaryqLogic.types);
document.querySelector('#storage-note').hidden = false;
retry.addEventListener('click', loadReports);
loadReports();
