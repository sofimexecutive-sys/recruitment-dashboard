const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../public/recruitment_dashboard.html'), 'utf8');
const range = (start, end) => {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, 'Expected parser implementation');
  return source.slice(a, b);
};
const ctx = vm.createContext({});
vm.runInContext([
  range('const ALL_STAGES=', 'function clearFunnelData'),
  range('function buildFromRows(', 'function gc('),
  range('const DEFAULT_GROUPS =', 'const DASHBOARD_VERSION'),
  'this.parseRows = buildFromRows; this.parseData = buildFromDataSheet; this.defaults = DEFAULT_GROUPS;',
].join('\n'), ctx);

const current = ['Новые','Приглашение на вакансию','Интервью с HR','Оценка заказчиком','Интервью с заказчиком','Финальное интервью','Предложение о работе','Оффер принят','Резерв','Выход на работу','Отказ'];
const old = ['Неразобранные','Связаться','Жду ответ — 1','Жду ответ — 2','Назначить собеседование с рекрутером','Назначено собеседование с рекрутером','Отправлен оффер','Испытательный срок'];
const result = Object.fromEntries([...current, ...old].map((s, i) => [s, i+1]));
const base = {'ID вакансии в Talantix':'test-vac', 'Название вакансии в Talantix':'Тест'};
const plain = x => JSON.parse(JSON.stringify(x));

test('wide report Данные keeps current and historical stages', () => {
  const parsed = ctx.parseData([{...base, ...result}]);
  assert.deepEqual(plain(parsed[0].stages), result);
});

test('row-based report Все вакансии keeps current, historical and future stage names', () => {
  const stages = {...result, 'Будущий тестовый этап':99};
  const rows = Object.entries(stages).map(([stage, count]) => ({...base, 'Этап':stage, 'Количество кандидатов, которые прошли через этап':count}));
  assert.deepEqual(plain(ctx.parseRows(rows)[0].stages), stages);
});

test('all current stages retain existing default chart groups', () => {
  for (const stage of current) {
    assert.equal(Object.values(ctx.defaults).filter(g => g.stages.includes(stage)).length, 1, stage);
  }
  assert.ok(ctx.defaults.offer.stages.includes('Предложение о работе'));
});
