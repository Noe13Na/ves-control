const $ = id => document.getElementById(id);
const fields = ['well-id', 'depth', 'static-level', 'well-diameter', 'sample-depth', 'minimum', 'purged', 'cell-volume', 'other-volume', 'system-flow'];
const readingFields = [
  ['time', 'Horário', 'time'], ['level', 'Nível d’água (m)'], ['flow', 'Vazão (mL/min)'],
  ['temp', 'Temperatura (°C)'], ['ph', 'pH'], ['ec', 'Condutividade (µS/cm)'],
  ['od', 'OD (mg/L)'], ['orp', 'ORP (mV)'], ['ntu', 'Turbidez (NTU)'], ['aspect', 'Aspecto', 'text']
];
const storageKey = 'als-central-field-draft-v1';
const format = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const tubeMl = (lengthM, diameterMm) => Math.PI * (diameterMm / 2) ** 2 * lengthM;
const number = input => input.value !== '' && input.validity.valid && Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null;
const from = id => number($(id));
const write = (id, value) => { $(id).textContent = display(value); };
const display = value => Number.isFinite(value) ? format.format(value) : '—';

function addRow(container, legend, specs, defaults = {}) {
  const row = document.createElement('fieldset');
  const title = document.createElement('legend');
  title.textContent = legend;
  const grid = document.createElement('div');
  grid.className = 'field-grid';
  for (const [key, label, type = 'number'] of specs) {
    const wrapper = document.createElement('label');
    const input = document.createElement('input');
    input.name = key;
    input.type = type;
    input.value = defaults[key] ?? '';
    if (type === 'number') {
      input.step = 'any';
      input.inputMode = 'decimal';
      if (!['orp', 'temp'].includes(key)) input.min = '0';
      if (key === 'ph') input.max = '14';
    }
    wrapper.append(label, input);
    grid.append(wrapper);
  }
  const total = document.createElement('p');
  total.dataset.result = '';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.textContent = 'Remover';
  remove.addEventListener('click', () => {
    row.remove();
    update();
    save();
  });
  row.append(title, grid, total, remove);
  container.append(row);
}
function addHose(initial) {
  addRow($('hoses'), 'Trecho de mangueira', [['length', 'Comprimento (m)'], ['diameter', 'Diâmetro interno (mm)']], initial);
}
function addReading(initial) {
  addRow($('readings'), 'Leitura de campo', readingFields, initial);
}
function update() {
  const depth = from('depth');
  const level = from('static-level');
  const diameter = from('well-diameter');
  const sample = from('sample-depth');
  const invalidLevel = depth !== null && level !== null && level > depth;
  const invalidSample = sample !== null && depth !== null && sample > depth;
  $('well-error').textContent = [
    invalidLevel ? 'O nível estático deve ser menor ou igual à profundidade total.' : '',
    invalidSample ? 'A profundidade da amostragem deve estar dentro do poço.' : '',
    diameter === 0 ? 'Informe um diâmetro interno maior que zero.' : ''
  ].filter(Boolean).join(' ');
  const column = depth === null || level === null || invalidLevel ? null : depth - level;
  write('water-column', column);
  write('well-volume', column !== null && diameter > 0 ? tubeMl(column, diameter) / 1000 : null);
  write('sample-result', invalidSample ? null : sample);
  write('minimum-result', from('minimum'));
  write('purged-result', from('purged'));
  const hoseVolumes = Array.from($('hoses').children, row => {
    const length = number(row.querySelector('[name=length]'));
    const diameter = number(row.querySelector('[name=diameter]'));
    const value = length > 0 && diameter > 0 ? tubeMl(length, diameter) : null;
    row.querySelector('[data-result]').textContent = `Volume do trecho (mL): ${display(value)}`;
    return value;
  });
  const components = [from('cell-volume'), from('other-volume'), ...hoseVolumes];
  const total = components.every(Number.isFinite) ? components.reduce((sum, value) => sum + value, 0) : null;
  const flow = from('system-flow');
  write('system-volume', total);
  write('renewal-time', total !== null && flow > 0 ? total / flow : null);
  for (const row of $('readings').children) {
    const measured = number(row.querySelector('[name=level]'));
    const valid = !invalidLevel && measured !== null && level !== null && (depth === null || measured <= depth);
    row.querySelector('[data-result]').textContent = `Rebaixamento (m): ${display(valid ? measured - level : null)}`;
  }
}
function snapshot(id) {
  return Array.from($(id).children, row => Object.fromEntries(
    Array.from(row.querySelectorAll('input'), input => [input.name, input.value])
  ));
}
function save() {
  try {
    const values = Object.fromEntries(fields.map(id => [id, $(id).value]));
    localStorage.setItem(storageKey, JSON.stringify({ values, hoses: snapshot('hoses'), readings: snapshot('readings') }));
    $('storage-status').textContent = 'Rascunho salvo neste aparelho.';
  } catch {
    $('storage-status').textContent = 'O aparelho não conseguiu salvar o rascunho.';
  }
}
let draft = {};
try { draft = JSON.parse(localStorage.getItem(storageKey) || '{}') ?? {}; } catch {}
for (const id of fields) $(id).value = draft.values?.[id] ?? '';
(draft.hoses ?? [{}]).forEach(addHose);
(draft.readings ?? []).forEach(addReading);
for (const [id, add] of [['add-hose', addHose], ['add-reading', addReading]]) {
  $(id).addEventListener('click', () => {
    add();
    update();
    save();
  });
}
document.addEventListener('input', () => {
  update();
  save();
});
update();
