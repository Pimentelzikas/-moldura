# Moldura

App de wallpapers animados para Windows, feito em Electron. Versão 0.2.0, nome provisório.

## O que tem
- 23 wallpapers animados originais, desenhados ao vivo (`src/scenes-dark.js` e `src/scenes.js`)
- Importação de imagens, GIFs, vídeos e HTML, e dos vídeos do Wallpaper Engine já baixados no PC (uso pessoal)
- Um wallpaper por monitor, com zoom e posição
- Widgets: relógio, data, calendário, nota, clima, CPU e memória, música, bateria e saudação
- Dock com apps fixados, controle de música e menu de apps (Ctrl + Alt + Espaço)
- Cursores próprios e importação de pacotes .cur/.ani
- Melhoria de imagem com Real-ESRGAN, rodando no próprio PC
- Troca automática e pausa em jogos, janela maximizada e bateria

## Ainda não testado num Windows real
Encaixe atrás dos ícones, pausa automática, troca de cursor, lista de apps, música, Wallpaper Engine e o motor de IA.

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
