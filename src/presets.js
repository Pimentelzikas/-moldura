// Presets prontos da aba Minha tela. Posições em % da tela; o tamanho acompanha a altura do monitor.
const fx = (o) => ({ brilho: 1, sat: 1, blur: 0, vinheta: 0, efeito: '', ...o });

export const PRESETS = [
  { id: 'so-hora', name: 'Só a hora', widgets: [
    { type: 'relogio', f: 'fina', x: 50, y: 42, s: 1.25 },
    { type: 'data', f: 'fina', x: 50, y: 61, s: 0.65 },
  ], fx: fx({ vinheta: 0.25 }) },
  { id: 'editorial', name: 'Editorial', widgets: [
    { type: 'data', f: 'serifa', a: 'esq', x: 5, y: 13, s: 1.3 },
    { type: 'relogio', f: 'serifa', a: 'dir', x: 95, y: 11, s: 0.55 },
    { type: 'frase', f: 'serifa', a: 'esq', x: 5, y: 88, s: 1.05, text: 'Menos, mas melhor.' },
  ], fx: fx({ brilho: 0.9, vinheta: 0.55 }) },
  { id: 'canto', name: 'Cantinho', widgets: [
    { type: 'relogio', a: 'esq', x: 4.5, y: 77, s: 0.85 },
    { type: 'saudacao', a: 'esq', x: 4.5, y: 89.5, s: 0.6 },
  ], fx: fx({ vinheta: 0.35 }) },
  { id: 'extenso', name: 'Por extenso', widgets: [
    { type: 'relogio', v: 'extenso', f: 'serifa', a: 'esq', x: 8, y: 50, s: 1.6 },
  ], fx: fx({ brilho: 0.72, vinheta: 0.3 }) },
  { id: 'poster', name: 'Pôster', widgets: [
    { type: 'relogio', v: 'empilhado', x: 50, y: 50, s: 2.1 },
  ], fx: fx({ brilho: 0.65, sat: 0.7 }) },
  { id: 'pb', name: 'Preto e branco', widgets: [
    { type: 'relogio', f: 'fina', x: 50, y: 85, s: 0.6 },
  ], fx: fx({ sat: 0, brilho: 0.92, vinheta: 0.65 }) },
  { id: 'foco', name: 'Foco', widgets: [
    { type: 'relogio', v: 'analogico', f: 'fina', x: 34, y: 50, s: 1.35 },
    { type: 'tarefas', a: 'esq', x: 57, y: 50, s: 1.4, text: 'A coisa mais importante\nA segunda\nx Já fiz essa' },
  ], fx: fx({ brilho: 0.45, blur: 14 }) },
  { id: 'som', name: 'No som', widgets: [
    { type: 'relogio', f: 'fina', x: 50, y: 18, s: 0.6 },
    { type: 'musica', x: 50, y: 66, s: 0.85 },
    { type: 'audio', x: 50, y: 83, s: 1.1 },
  ], fx: fx({ brilho: 0.72, vinheta: 0.45 }) },
  { id: 'painel', name: 'Painel de vidro', widgets: [
    { type: 'relogio', plate: true, x: 85, y: 16, s: 0.55 },
    { type: 'calendario', plate: true, x: 85, y: 47, s: 1 },
    { type: 'clima', plate: true, x: 85, y: 79, s: 0.6 },
  ], fx: fx({}) },
  { id: 'limpo', name: 'Tela limpa', widgets: [], fx: fx({}) },
];
