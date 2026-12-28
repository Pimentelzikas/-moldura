// Painéis da barra: som, apps em segundo plano e calendário. São nossos, para funcionar com a barra do Windows escondida.
const box = document.getElementById('p');
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null && k !== false)); return e; };
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.onclick = fn; return b; };
const links = (list) => el('div', 'links', ...list.map(([k, t]) => btn('ln', t, () => dock.call('settings', k))));
let mode = '', vol = null;

function som() {
  const range = el('input'); range.type = 'range'; range.min = 0; range.max = 100; range.setAttribute('aria-label', 'Volume');
  const num = el('b', 'num', '…'), mute = btn('mute', 'Silenciar', () => send('mute'));
  range.disabled = mute.disabled = true;
  const warn = el('p', 'warn');
  let wait = 0;
  range.oninput = () => { num.textContent = range.value + '%'; clearTimeout(wait); wait = setTimeout(() => send('set', +range.value), 60); };
  vol = (v) => {
    if (!v) { warn.textContent = 'Não consegui ler o volume. Abra o som do Windows abaixo.'; num.textContent = ''; range.hidden = mute.hidden = true; return; }
    warn.textContent = ''; range.hidden = mute.hidden = range.disabled = mute.disabled = false; range.value = v.level; num.textContent = v.muted ? 'mudo' : v.level + '%';
    mute.textContent = v.muted ? 'Voltar o som' : 'Silenciar';
  };
  box.replaceChildren(el('header', '', el('h2', '', 'Som'), num), range, mute, warn,
    links([['som', 'Saída de som'], ['wifi', 'Wi-Fi'], ['bluetooth', 'Bluetooth'], ['energia', 'Bateria e energia']]));
  send('get');
}
async function send(cmd, value) { const v = await dock.call('volume', cmd, value).catch(() => null); if (mode === 'som') vol(v); }

async function fundo() {
  const list = el('div', 'bg', el('p', 'warn', 'Procurando…'));
  box.replaceChildren(el('header', '', el('h2', '', 'Em segundo plano')), list);
  const apps = await dock.call('background').catch(() => []);
  if (mode !== 'fundo') return;
  list.replaceChildren(...(apps.length ? apps.map((a) => {
    const open = btn('open', '', () => dock.call('backgroundOpen', a.id));
    let pic; if (a.icon) { pic = new Image(); pic.src = a.icon; pic.alt = ''; } else pic = el('i', 'lt', a.name[0].toUpperCase());
    open.append(pic, el('span', '', a.name));
    const end = btn('end', '✕', async () => {
      // encerrar pede um segundo clique: o app pode ter coisa sem salvar
      if (!end.classList.contains('sure')) { end.classList.add('sure'); end.textContent = 'Encerrar?'; return; }
      end.disabled = true;
      if (await dock.call('backgroundEnd', a.id).catch(() => false)) row.remove(); else { end.disabled = false; end.textContent = 'Não deu'; }
    });
    end.title = 'Encerrar ' + a.name;
    const row = el('div', 'row', open, end);
    return row;
  }) : [el('p', 'warn', 'Nenhum app escondido agora.')]));
}

let month = 0;
function data() {
  const now = new Date(), d = new Date(now.getFullYear(), now.getMonth() + month, 1);
  const cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => el('small', '', x));
  for (let i = 0; i < d.getDay(); i++) cells.push(el('span'));
  for (let n = 1, last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); n <= last; n++) cells.push(el('span', !month && n === now.getDate() ? 'today' : '', String(n)));
  const prev = btn('nav', '‹', () => { month--; data(); }), next = btn('nav', '›', () => { month++; data(); });
  prev.title = 'Mês anterior'; next.title = 'Próximo mês';
  box.replaceChildren(el('header', '', el('h2', '', d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })), el('div', '', prev, next)),
    el('div', 'cal', ...cells), links([['avisos', 'Notificações'], ['hora', 'Data e hora']]));
}

dock.on('pop', (m) => { mode = m; month = 0; ({ som, fundo, data })[m]?.(); });
addEventListener('keydown', (e) => e.key === 'Escape' && dock.call('popHide'));
