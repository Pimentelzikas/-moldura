# Moldura

App para deixar a área de trabalho do Windows com a sua cara: wallpapers, widgets, barra de tarefas e dock. Feito em Electron. Versão 0.3, nome provisório.

## O que tem
- **Explorar:** busca de wallpapers na internet (Wallhaven, só conteúdo livre), com categorias, busca em português ou inglês e download com um clique
- 23 wallpapers animados originais (`src/scenes-dark.js` e `src/scenes.js`) e importação de imagens, GIFs, vídeos, HTML e vídeos do Wallpaper Engine já baixados no PC
- **Presets** prontos na aba Minha tela, e dá para salvar os seus
- Widgets: relógio (digital, empilhado, ponteiros, por extenso, flip), data, calendário, saudação, clima, música, barras do som, tarefas, frase, contagem regressiva, ano, nota, CPU e memória, bateria
- Filtros (brilho, cor, desfoque, sombra) e efeitos animados (zoom lento, chuva, neve, brasas, pétalas, vaga-lumes, poeira)
- **Barra de tarefas** própria (ou dock flutuante), com janelas abertas, música, volume, clima e relógio; pode esconder a barra do Windows
- Ajustes da barra original do Windows e opção de esconder os ícones da área de trabalho
- Um wallpaper por monitor, cursores, melhoria de imagem com Real-ESRGAN, troca automática e pausa em jogos
- **Atualização automática**

## Atualização automática
Cada mudança que chega na `main` vira um instalador novo em Releases (`.github/workflows/release.yml`), junto com um `latest.json` (versão e SHA-256). O app instalado lê esse arquivo de tempos em tempos, baixa, confere o SHA-256 e instala em silêncio quando a janela está fechada e o PC parado. Também dá para pedir em Ajustes.

Para o app conseguir baixar, **as versões precisam ser públicas**. Duas formas:
1. deixar este repositório público; ou
2. manter o código privado e publicar em outro repositório público: crie a variável `RELEASES_REPO` (`usuario/repositorio`, com pelo menos um arquivo) e o segredo `RELEASES_TOKEN` (token com permissão de escrita nele) em Settings > Secrets and variables > Actions.

Quem tem a versão 0.2 precisa baixar o instalador à mão uma última vez.

## Ainda não testado num Windows real
Barra de tarefas (esconder a do Windows, reservar espaço, janelas abertas), esconder ícones, barras do som, encaixe atrás dos ícones, pausa automática, troca de cursor, lista de apps, música, Wallpaper Engine e o motor de IA.

## Rodar e testar
```
npm install
npm start
npm test
```

## Gerar o instalador à mão (Linux, com `nsis` instalado)
```
./build.sh <pasta do Electron win32-x64 extraído> <pasta do pacote @koromix/koffi-win32-x64>
```
O resultado sai em `dist/Moldura-Setup.exe`.

## Créditos
Imagens da aba Explorar são do [Wallhaven](https://wallhaven.cc) e pertencem a quem as criou: uso pessoal. Fonte Instrument Serif sob a licença OFL (`src/fonts/InstrumentSerif-LICENSE.txt`).
