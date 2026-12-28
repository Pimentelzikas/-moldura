const $ = (i) => document.getElementById(i); let apps = [], pins = [], sel = 0, shown = [];
const cache = new Map(), n = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const io = new IntersectionObserver((es) => es.forEach(async (e) => { if (!e.isIntersecting) return; io.unobserve(e.target); const id = e.target.dataset.id; if (!cache.has(id)) cache.set(id, await dock.call('icon', id)); const u = cache.get(id); if (u) { const m = new Image(); m.src = u; m.alt = ''; e.target.firstChild.replaceWith(m); } }));
function draw() {
  const q = n($('q').value.trim());
  shown = apps.filter((a) => n(a.name).includes(q)).sort((a, b) => q ? n(b.name).startsWith(q) - n(a.name).startsWith(q) : pins.includes(b.id) - pins.includes(a.id));
  $('l').replaceChildren(...(shown.length ? shown.map((a, i) => { const b = el('button', 'i' + (q && i === sel ? ' on' : '')); b.dataset.id = a.id; b.title = a.name; b.append(el('div', 'lt', a.name[0]?.toUpperCase()), el('span', '', a.name)); b.onclick = () => dock.call('open', a.id); io.observe(b); return b; }) : [el('div', 'none', apps.length ? 'Nenhum app com esse nome.' : 'Procurando seus apps')]));
}
$('q').oninput = () => { sel = 0; draw(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') dock.call('hide'); if (e.key === 'Enter' && document.activeElement === $('q') && shown[0]) dock.call('open', shown[0].id); });
function foot(ask) {
  const b = (t, f, c) => { const x = el('button', c, t); x.onclick = f; return x; };
  $('f').replaceChildren(...(ask ? [el('span', 's', `${ask === 'desligar' ? 'Desligar' : 'Reiniciar'} o computador agora? Salve seu trabalho antes.`), b('Cancelar', () => foot()), b(ask === 'desligar' ? 'Desligar' : 'Reiniciar', () => dock.call('power', ask))]
    : [b('Abrir a Moldura', () => dock.call('moldura'), 's'), b('Bloquear', () => dock.call('power', 'bloquear')), b('Reiniciar', () => foot('reiniciar')), b('Desligar', () => foot('desligar'))]));
}
dock.on('menu', async (p) => { pins = p; sel = 0; $('q').value = ''; $('q').focus(); foot(); draw(); apps = await dock.call('apps'); draw(); });
