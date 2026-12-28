// Junta os apps fixados com as janelas abertas, como a barra do Windows: um ícone por programa.
export function groupApps(pins, windows) {
  const key = (x) => String(x.exe || '').toLowerCase();
  const out = pins.map((p) => ({ id: p.id, name: p.name, icon: p.icon, key: key(p), wins: [] }));
  const byKey = new Map(out.filter((g) => g.key).map((g) => [g.key, g]));
  for (const w of windows) {
    const k = key(w);
    let g = k ? byKey.get(k) : null;
    if (!g) { g = { name: w.name, icon: w.icon, key: k, wins: [] }; out.push(g); if (k) byKey.set(k, g); }
    g.icon ||= w.icon;
    g.wins.push(w);
  }
  return out;
}
// Qual janela o clique traz: se o programa já está na frente, passa para a próxima.
export function nextWindow(wins) {
  const i = wins.findIndex((w) => w.active);
  return wins[i < 0 ? 0 : (i + 1) % wins.length];
}
