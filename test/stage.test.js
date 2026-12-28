const test = require('node:test'), assert = require('node:assert');

test('hora por extenso, contagem de dias e filtros', async () => {
  const { porExtenso, diasAte, filterCss } = await import('../src/stage.js');
  assert.deepEqual(porExtenso(5, 6), ['são', 'cinco', 'e seis']);
  assert.equal(porExtenso(1, 30)[0], 'é');
  assert.equal(diasAte('2026-12-31', new Date(2026, 11, 28, 23, 0)), 3);
  assert.equal(filterCss({ brilho: 1, sat: 0, blur: 0 }), 'saturate(0)');
});
