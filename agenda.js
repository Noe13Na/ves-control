const $ = id => document.getElementById(id);
const scopeSelect = $('scope');
const zone = 'America/Sao_Paulo';
const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: zone, timeStyle: 'medium' });
const dateFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: zone, dateStyle: 'full' });
const dateParts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
const brasilia = now => {
  const parts = Object.fromEntries(dateParts.formatToParts(now).map(({ type, value }) => [type, value]));
  return [Number(parts.year), Number(parts.month) - 1, Number(parts.day)];
};
let [year, month] = brasilia(new Date());
const scopes = { BR: 'Brasil', MG: 'Minas Gerais', BH: 'Belo Horizonte', CT: 'Contagem' };
const fixed = [
  [1, 1, 'Confraternização Universal', ['BR']],
  [4, 21, 'Tiradentes · data magna de MG', ['BR', 'MG']],
  [5, 1, 'Dia do Trabalho', ['BR']],
  [8, 15, 'Nossa Senhora da Boa Viagem', ['BH']],
  [9, 7, 'Independência do Brasil', ['BR']],
  [10, 12, 'Nossa Senhora Aparecida', ['BR']],
  [11, 2, 'Finados', ['BR']],
  [11, 15, 'Proclamação da República', ['BR']],
  [11, 20, 'Dia Nacional de Zumbi e da Consciência Negra', ['BR']],
  [12, 8, 'Imaculada Conceição', ['BH']],
  [12, 25, 'Natal', ['BR']]
];
function easter(y) {
  // Computus gregoriano de Meeus/Jones/Butcher.
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
  const offset = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return new Date(Date.UTC(y, Math.floor(offset / 31) - 1, offset % 31 + 1));
}
function entries(y) {
  const sunday = easter(y);
  const movable = [
    [-9, 'Jubileu de Nossa Senhora das Dores', ['CT']],
    [-2, 'Sexta-feira da Paixão', ['BH', 'CT']],
    [60, 'Corpus Christi', ['BH', 'CT']]
  ].map(([offset, label, regions]) => {
    const date = new Date(sunday);
    date.setUTCDate(date.getUTCDate() + offset);
    return [date.getUTCMonth() + 1, date.getUTCDate(), label, regions];
  });
  return fixed.concat(movable);
}
function render() {
  const first = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  $('month').textContent = first.toLocaleDateString('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const scope = scopeSelect.value;
  const events = entries(year).filter(([m, , , regions]) => m === month + 1 && (scope === 'all' || regions.includes(scope))).sort((a,b) => a[1] - b[1]);
  const grid = $('calendar');
  const list = $('holidays');
  grid.replaceChildren();
  list.replaceChildren();
  const cell = (value, style = '') => {
    const element = document.createElement('span');
    element.textContent = value;
    element.className = style;
    grid.append(element);
  };
  ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].forEach(day => cell(day));
  for (let blank = 0; blank < first.getUTCDay(); blank++) cell('');
  const [currentYear, currentMonth, currentDay] = brasilia(new Date());
  for (let day = 1; day <= lastDay; day++) {
    const today = currentYear === year && currentMonth === month && currentDay === day;
    cell(day, [today ? 'today' : '', events.some(event => event[1] === day) ? 'holiday' : ''].join(' '));
  }
  for (const [, day, label, regions] of events) {
    const item = document.createElement('li');
    item.textContent = `${day}/${month + 1} · ${label} (${regions.map(region => scopes[region]).join(', ')})`;
    list.append(item);
  }
  if (!events.length) {
    const item = document.createElement('li');
    item.textContent = 'Nenhum feriado neste mês para a abrangência selecionada.';
    list.append(item);
  }
}
function move(amount) {
  const date = new Date(Date.UTC(year, month + amount, 1));
  year = date.getUTCFullYear();
  month = date.getUTCMonth();
  render();
}
function tick() {
  const now = new Date();
  $('clock').textContent = timeFormat.format(now);
  const date = dateFormat.format(now);
  if ($('clock-date').textContent !== date) {
    $('clock-date').textContent = date;
    if (scopeSelect) render();
  }
}
$('prev')?.addEventListener('click', () => move(-1));
$('next')?.addEventListener('click', () => move(1));
scopeSelect?.addEventListener('change', render);
tick();
setInterval(tick, 1000);
