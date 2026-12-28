# Moldura

App de wallpapers animados para Windows, feito em Electron. Versão 0.1.0, nome provisório.

## O que tem
- 12 wallpapers animados originais, desenhados ao vivo (`src/scenes.js`)
- Importação de imagens, GIFs, vídeos e HTML
- Um wallpaper por monitor, com zoom e posição
- Widgets: relógio, data, calendário, nota, clima, CPU e memória
- Troca automática e pausa em jogos, janela maximizada e bateria

## Ainda não testado
O encaixe atrás dos ícones e a pausa automática (`src/win32.js`) ainda precisam ser testados num Windows real.

## Rodar no Windows
```
npm install
npm start
```

## Gerar o instalador (Linux, com `nsis` instalado)
```
./build.sh <pasta do Electron win32-x64 extraído> <pasta do pacote @koromix/koffi-win32-x64>
```
O resultado sai em `dist/Moldura-Setup.exe`.
