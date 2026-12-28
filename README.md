<p align="center"><img src="docs/capa.webp" alt="Vitral. Sua tela, peça por peça." width="100%"></p>

<p align="center">
  <a href="https://github.com/Pimentelzikas/-moldura/releases/latest/download/Vitral-Setup.exe"><img src="docs/baixar.png" alt="Baixar para Windows" width="240"></a>
</p>

O Vitral deixa a área de trabalho do Windows com a sua cara. Você escolhe o fundo, encaixa relógio e widgets onde quiser e, se quiser, troca a barra de tarefas por uma mais bonita.

<p align="center">
  <img src="docs/area-de-trabalho.jpg" alt="Área de trabalho com o relógio no centro e a barra do Vitral no rodapé" width="100%">
  <br><sub>Montagem com o wallpaper e a barra do próprio app.</sub>
</p>

## Comece por um preset

São 27 composições prontas, divididas em Clean, Editorial, Vibe e Rotina. Clique, veja na hora e ajuste o que quiser.

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/preset-poster.jpg" alt="Preset Pôster"><br><sub>Pôster</sub></td>
    <td align="center" width="33%"><img src="docs/preset-capa.jpg" alt="Preset Capa de revista"><br><sub>Capa de revista</sub></td>
    <td align="center" width="33%"><img src="docs/preset-legenda.jpg" alt="Preset Legenda de museu"><br><sub>Legenda de museu</sub></td>
  </tr>
  <tr>
    <td align="center" width="33%"><img src="docs/preset-editorial.jpg" alt="Preset Editorial"><br><sub>Editorial</sub></td>
    <td align="center" width="33%"><img src="docs/preset-canto.jpg" alt="Preset Cantinho"><br><sub>Cantinho</sub></td>
    <td align="center" width="33%"><img src="docs/preset-manifesto.jpg" alt="Preset Manifesto"><br><sub>Manifesto</sub></td>
  </tr>
</table>

## Monte a sua

Arraste os widgets na prévia, mude fonte e cor, aplique filtros e efeitos como chuva, neve ou pétalas. Gostou? Salve como preset.

<img src="docs/minha-tela.jpg" alt="Tela Minha tela, com a prévia, os presets e os widgets" width="100%">

## Escolha o fundo

- 23 wallpapers animados que já vêm no app
- **Explorar:** busca de imagens na internet, por categoria ou palavra, com download em um clique
- Suas fotos, GIFs, vídeos e os vídeos do Wallpaper Engine que já estão no PC

<img src="docs/galeria.jpg" alt="Galeria com os wallpapers animados" width="100%">

## E ainda

<table>
  <tr><td><b>Barra de tarefas ou dock</b></td><td>Apps no centro, janelas abertas, música, volume, clima e relógio</td></tr>
  <tr><td><b>Widgets</b></td><td>Relógio em cinco estilos, calendário, clima, música, tarefas, contagem regressiva e mais</td></tr>
  <tr><td><b>Área limpa</b></td><td>Esconda os ícones ou a barra do Windows quando quiser</td></tr>
  <tr><td><b>Detalhes</b></td><td>Um wallpaper por monitor, cursores, melhoria de imagem, troca automática e pausa em jogos</td></tr>
</table>

## Como instalar

1. Baixe o [Vitral-Setup.exe](https://github.com/Pimentelzikas/-moldura/releases/latest/download/Vitral-Setup.exe) e abra.
2. Se aparecer "O Windows protegeu o computador", clique em **Mais informações** e depois em **Executar assim mesmo**. O aviso aparece porque o instalador ainda não tem certificado.
3. Pronto. As próximas versões chegam sozinhas.

> O app ainda está em testes no Windows, principalmente a barra de tarefas. Se algo não funcionar, abra uma [issue](https://github.com/Pimentelzikas/-moldura/issues).

<details>
<summary><b>Para quem for mexer no código</b></summary>

Feito em Electron. Para rodar e testar:

```
npm install
npm start
npm test
```

Para gerar o instalador à mão (Linux, com `nsis` instalado):

```
./build.sh <pasta do Electron win32-x64 extraído> <pasta do pacote @koromix/koffi-win32-x64>
```

**O nome antigo.** O app se chamava Moldura. A pasta de instalação, o `Moldura.exe` e a pasta de dados mantêm esse nome, para quem já tinha instalado atualizar sem perder nada.

**Atualização automática.** Cada mudança que chega na `main` vira uma versão em Releases (`.github/workflows/release.yml`) com o instalador e um `latest.json` (versão e SHA-256). O app lê esse arquivo, baixa, confere o SHA-256 e instala quando a janela está fechada e o PC parado. Para isso as versões precisam ser públicas: ou este repositório é público, ou você publica em outro, com a variável `RELEASES_REPO` e o segredo `RELEASES_TOKEN`.

**Ainda não testado num Windows real:** barra de tarefas (esconder a do Windows, reservar espaço, janelas abertas, painéis de som e avisos), esconder ícones, barras do som, encaixe atrás dos ícones, pausa automática, troca de cursor, lista de apps, música, Wallpaper Engine e o motor de IA.

</details>

## Créditos

As imagens da aba Explorar vêm do [Wallhaven](https://wallhaven.cc) e pertencem a quem as criou: são para uso pessoal. Fonte Instrument Serif sob a licença OFL (`src/fonts/InstrumentSerif-LICENSE.txt`).
