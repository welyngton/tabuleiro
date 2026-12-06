# Tabuleiro

Plataforma de jogos de tabuleiro no navegador. Começa com **xadrez** e **damas** (regra brasileira), com:

- Jogo contra o computador (4 níveis), 2 jogadores no mesmo aparelho e **online** (sala por nome ou lista de jogadores aguardando).
- Relógio configurável: tempo base, acréscimo por lance e **acréscimo por captura** (xadrez).
- **Ranking** (Elo) e **estatísticas globais** por jogo.
- **Modo aprendizado** com lições interativas, **glossário** e **catálogo de regras**.
- Arte original 2D com volume e sombra, renderizada com **Phaser**.

## Tecnologia

- Vite + TypeScript, tabuleiro em [Phaser](https://phaser.io), interface em HTML/CSS.
- Regras do xadrez: [chess.js](https://github.com/jhlywa/chess.js). Damas: motor próprio (`src/games/checkers`).
- Firebase: Hosting, Authentication (anônimo + Google), Firestore e Google Analytics.

## Desenvolvimento

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes dos motores e das lições
```

A configuração do Firebase fica em `src/firebaseConfig.ts`. Sem ela, o site funciona sem o modo online.

Para testar o online localmente com os emuladores:

```bash
npx firebase emulators:start --only auth,firestore
VITE_USE_EMULATOR=1 npm run dev
```

## Deploy

```bash
npm run deploy     # build + firebase deploy (hosting, regras e índices do Firestore)
```

No console do Firebase, ative os provedores **Anônimo** e **Google** em Authentication.

## Estrutura

```
src/games/        motores de regras (xadrez, damas) com IA
src/scene/        tabuleiro Phaser (BoardView)
src/art/          arte SVG das peças e mascote
src/game/         relógio, partidas locais/online (Firestore)
src/pages/        telas
src/content/      lições, glossário e regras
```
