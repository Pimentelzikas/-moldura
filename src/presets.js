// Presets prontos da aba Minha tela. Posições em % da tela; o tamanho acompanha a altura do monitor.
const fx = (o) => ({ brilho: 1, sat: 1, blur: 0, vinheta: 0, efeito: '', ...o });
const FIM_DO_ANO = `${new Date().getFullYear()}-12-31`;
const CREME = '#f3e9dc', ROSA = '#f4b6c2', VERMELHO = '#e8484f', AZUL = '#9fd3ff', DOURADO = '#d9c27c';

export const PRESET_CATS = [['todos', 'Todos'], ['clean', 'Clean'], ['editorial', 'Editorial'], ['vibe', 'Vibe'], ['rotina', 'Rotina']];

export const PRESETS = [
  // ---------- clean ----------
  { id: 'so-hora', cat: 'clean', name: 'Só a hora', widgets: [
    { type: 'relogio', f: 'fina', x: 50, y: 42, s: 1.25 },
    { type: 'data', f: 'fina', x: 50, y: 62, s: 0.85 },
  ], fx: fx({ vinheta: 0.25 }) },
  { id: 'canto', cat: 'clean', name: 'Cantinho', widgets: [
    { type: 'relogio', a: 'esq', x: 4.5, y: 77, s: 0.85 },
    { type: 'saudacao', a: 'esq', x: 4.5, y: 89.5, s: 0.75 },
  ], fx: fx({ vinheta: 0.35 }) },
  { id: 'rodape', cat: 'clean', name: 'Rodapé', widgets: [
    { type: 'relogio', f: 'fina', a: 'esq', x: 4, y: 89, s: 0.75 },
    { type: 'data', f: 'fina', a: 'dir', x: 96, y: 89, s: 0.85 },
  ], fx: fx({ vinheta: 0.45 }) },
  { id: 'margem', cat: 'clean', name: 'Margem', widgets: [
    { type: 'relogio', f: 'serifa', a: 'dir', x: 94, y: 44, s: 1.05 },
    { type: 'data', f: 'serifa', a: 'dir', x: 94, y: 63, s: 0.9 },
  ], fx: fx({ brilho: 0.85, vinheta: 0.3 }) },
  { id: 'cantos', cat: 'clean', name: 'Quatro cantos', widgets: [
    { type: 'data', f: 'fina', a: 'esq', x: 4, y: 11, s: 0.85 },
    { type: 'clima', f: 'fina', a: 'dir', x: 96, y: 14, s: 0.8 },
    { type: 'saudacao', f: 'fina', a: 'esq', x: 4, y: 89, s: 0.8 },
    { type: 'relogio', f: 'fina', a: 'dir', x: 96, y: 89, s: 0.75 },
  ], fx: fx({ vinheta: 0.4 }) },
  { id: 'legenda', cat: 'clean', name: 'Legenda de museu', widgets: [
    { type: 'frase', tone: 'escuro', plate: true, a: 'esq', x: 4, y: 86, s: 0.68, text: 'Sem título\nColeção particular' },
  ], fx: fx({}) },
  { id: 'pb', cat: 'clean', name: 'Preto e branco', widgets: [
    { type: 'relogio', f: 'fina', x: 50, y: 85, s: 0.6 },
  ], fx: fx({ sat: 0, brilho: 0.92, vinheta: 0.65 }) },
  { id: 'cinema', cat: 'clean', name: 'Cinema', widgets: [], fx: fx({ sat: 0.85, vinheta: 0.75, efeito: 'respirar' }) },
  { id: 'limpo', cat: 'clean', name: 'Tela limpa', widgets: [], fx: fx({}) },

  // ---------- editorial ----------
  { id: 'editorial', cat: 'editorial', name: 'Editorial', widgets: [
    { type: 'data', f: 'serifa', a: 'esq', x: 5, y: 13, s: 1.3 },
    { type: 'relogio', f: 'serifa', a: 'dir', x: 95, y: 11, s: 0.55 },
    { type: 'frase', f: 'serifa', a: 'esq', x: 5, y: 88, s: 1.05, text: 'Menos, mas melhor.' },
  ], fx: fx({ brilho: 0.9, vinheta: 0.55 }) },
  { id: 'capa', cat: 'editorial', name: 'Capa de revista', widgets: [
    { type: 'data', f: 'serifa', x: 50, y: 17, s: 2.1 },
    { type: 'relogio', f: 'serifa', x: 50, y: 91, s: 0.45 },
  ], fx: fx({ brilho: 0.85, vinheta: 0.45 }) },
  { id: 'atelie', cat: 'editorial', name: 'Ateliê', widgets: [
    { type: 'frase', f: 'serifa', color: CREME, x: 50, y: 82, s: 1.2, text: 'Feito sob medida.' },
    { type: 'relogio', f: 'serifa', color: CREME, x: 50, y: 92, s: 0.38 },
  ], fx: fx({ brilho: 0.82, sat: 0.55, vinheta: 0.6 }) },
  { id: 'manifesto', cat: 'editorial', name: 'Manifesto', widgets: [
    { type: 'frase', f: 'serifa', x: 50, y: 47, s: 2.3, text: 'Feito com\nintenção.' },
    { type: 'relogio', f: 'fina', x: 50, y: 90, s: 0.35 },
  ], fx: fx({ brilho: 0.5, sat: 0.5 }) },
  { id: 'extenso', cat: 'editorial', name: 'Por extenso', widgets: [
    { type: 'relogio', v: 'extenso', f: 'serifa', a: 'esq', x: 8, y: 50, s: 1.6 },
  ], fx: fx({ brilho: 0.72, vinheta: 0.3 }) },
  { id: 'poster', cat: 'editorial', name: 'Pôster', widgets: [
    { type: 'relogio', v: 'empilhado', x: 50, y: 50, s: 2.1 },
  ], fx: fx({ brilho: 0.65, sat: 0.7 }) },

  // ---------- vibe ----------
  { id: 'som', cat: 'vibe', name: 'No som', widgets: [
    { type: 'relogio', f: 'fina', x: 50, y: 18, s: 0.6 },
    { type: 'musica', x: 50, y: 66, s: 0.85 },
    { type: 'audio', x: 50, y: 83, s: 1.1 },
  ], fx: fx({ brilho: 0.72, vinheta: 0.45 }) },
  { id: 'chuva', cat: 'vibe', name: 'Dia de chuva', widgets: [
    { type: 'relogio', f: 'fina', a: 'esq', x: 6, y: 78, s: 1 },
    { type: 'data', f: 'fina', a: 'esq', x: 6, y: 91, s: 0.75 },
  ], fx: fx({ brilho: 0.65, sat: 0.55, vinheta: 0.35, efeito: 'chuva' }) },
  { id: 'noite', cat: 'vibe', name: 'Noite fria', widgets: [
    { type: 'relogio', f: 'fina', color: AZUL, x: 50, y: 24, s: 1.1 },
    { type: 'data', f: 'fina', color: AZUL, x: 50, y: 42, s: 0.8 },
  ], fx: fx({ brilho: 0.55, sat: 0.5, vinheta: 0.5, efeito: 'neve' }) },
  { id: 'brasa', cat: 'vibe', name: 'Brasa', widgets: [
    { type: 'relogio', v: 'empilhado', color: VERMELHO, a: 'esq', x: 7, y: 50, s: 1.7 },
  ], fx: fx({ brilho: 0.5, sat: 0.8, vinheta: 0.6, efeito: 'brasas' }) },
  { id: 'jardim', cat: 'vibe', name: 'Jardim', widgets: [
    { type: 'relogio', f: 'serifa', color: ROSA, x: 50, y: 18, s: 1.05 },
    { type: 'saudacao', f: 'serifa', color: ROSA, x: 50, y: 34, s: 0.8 },
  ], fx: fx({ brilho: 0.8, vinheta: 0.25, efeito: 'petalas' }) },
  { id: 'vagalumes', cat: 'vibe', name: 'Vaga-lumes', widgets: [
    { type: 'relogio', v: 'extenso', f: 'serifa', color: DOURADO, x: 50, y: 48, s: 1.25 },
  ], fx: fx({ brilho: 0.48, sat: 0.75, vinheta: 0.55, efeito: 'vagalumes' }) },

  // ---------- rotina ----------
  { id: 'foco', cat: 'rotina', name: 'Foco', widgets: [
    { type: 'relogio', v: 'analogico', f: 'fina', x: 34, y: 50, s: 1.35 },
    { type: 'tarefas', a: 'esq', x: 57, y: 50, s: 1.4, text: 'A coisa mais importante\nA segunda\nx Já fiz essa' },
  ], fx: fx({ brilho: 0.45, blur: 14 }) },
  { id: 'trabalho', cat: 'rotina', name: 'Dia de trabalho', widgets: [
    { type: 'data', a: 'esq', x: 5, y: 15, s: 1 },
    { type: 'relogio', f: 'fina', a: 'esq', x: 5, y: 32, s: 0.65 },
    { type: 'tarefas', plate: true, a: 'esq', x: 5, y: 68, s: 1.15, text: 'Planejar a semana\nProduzir o conteúdo\nResponder os clientes' },
  ], fx: fx({ brilho: 0.68, sat: 0.8, vinheta: 0.3 }) },
  { id: 'agenda', cat: 'rotina', name: 'Agenda', widgets: [
    { type: 'calendario', plate: true, x: 28, y: 50, s: 1.55 },
    { type: 'data', f: 'serifa', a: 'esq', x: 58, y: 43, s: 1.2 },
    { type: 'relogio', f: 'serifa', a: 'esq', x: 58, y: 62, s: 0.7 },
  ], fx: fx({ brilho: 0.55, blur: 10 }) },
  { id: 'contagem', cat: 'rotina', name: 'Contagem regressiva', widgets: [
    { type: 'contagem', x: 50, y: 45, s: 1.7, d: FIM_DO_ANO, text: 'o Ano Novo' },
    { type: 'ano', x: 50, y: 80, s: 0.85 },
  ], fx: fx({ brilho: 0.55, vinheta: 0.45 }) },
  { id: 'mesa', cat: 'rotina', name: 'Relógio de mesa', widgets: [
    { type: 'relogio', v: 'flip', x: 50, y: 48, s: 1.6 },
    { type: 'data', f: 'fina', x: 50, y: 70, s: 0.8 },
  ], fx: fx({ brilho: 0.5, sat: 0.6, vinheta: 0.55, efeito: 'poeira' }) },
  { id: 'painel', cat: 'rotina', name: 'Painel de vidro', widgets: [
    { type: 'relogio', plate: true, x: 85, y: 16, s: 0.55 },
    { type: 'calendario', plate: true, x: 85, y: 47, s: 1 },
    { type: 'clima', plate: true, x: 85, y: 79, s: 0.6 },
  ], fx: fx({}) },
];
