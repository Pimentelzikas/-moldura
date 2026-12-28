const test = require('node:test'), assert = require('node:assert');

test('a barra junta fixados e janelas do mesmo programa', async () => {
  const { groupApps, nextWindow } = await import('../src/group.js');
  const pins = [{ id: 'l:spotify', name: 'Spotify', exe: 'C:\\Apps\\Spotify.exe' }, { id: 's:fotos', name: 'Fotos' }];
  const wins = [{ h: '1', name: 'spotify', exe: 'c:\\apps\\spotify.exe' }, { h: '2', name: 'brave', exe: 'C:\\b.exe' }, { h: '3', name: 'brave', exe: 'C:\\b.exe' }, { h: '4', name: 'Sem caminho' }, { h: '5', name: 'Outro sem caminho' }];
  const g = groupApps(pins, wins);
  assert.deepEqual(g.map((x) => [x.name, x.wins.map((w) => w.h).join('')]), [['Spotify', '1'], ['Fotos', ''], ['brave', '23'], ['Sem caminho', '4'], ['Outro sem caminho', '5']]);
  assert.equal(nextWindow([{ h: '2', active: true }, { h: '3' }]).h, '3');
  assert.equal(nextWindow([{ h: '2' }, { h: '3', active: true }]).h, '2');
  assert.equal(nextWindow([{ h: '2', active: true }]).h, '2'); // uma só: o clique minimiza
});
