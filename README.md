# Senkai Heroes

RPG de ação 2D para navegador, baseado no RPG de mesa do grupo.

## Como rodar

1. Abra esta pasta no VS Code.
2. Abra o terminal (menu **Terminal → Novo Terminal**).
3. Na primeira vez, instale as dependências:

   ```
   npm install
   ```

4. Para jogar enquanto desenvolve:

   ```
   npm run dev
   ```

   O jogo abre no navegador e atualiza sozinho a cada arquivo salvo.

5. Para gerar a versão de publicação (pasta `dist`):

   ```
   npm run build
   ```

## Onde fica cada coisa

| Pasta / arquivo | O que tem |
| --- | --- |
| `src/dados/herois.js` | Atributos, Senkai, vida, cor do Senkai e aparência dos 5 heróis |
| `src/dados/npcs.js` | Moradores da vila e as falas (incluindo o tutorial do Erik) |
| `src/dados/monstros.js` | Monstros, chefe e quantos aparecem em cada região |
| `src/regras.js` | Regras de Senkai e combate: custos, chances, tempos |
| `src/mundo/constantes.js` | Tamanho do mapa, praia, montanha, túnel, vila e clareira do chefe |
| `src/cenas/Jogo.js` | Cena principal: só a ordem das coisas a cada quadro |
| `src/sistemas/mapa.js` | Terreno, colisão, linha de visão, árvores e desabamento do túnel |
| `src/sistemas/jogador.js` | Movimento, dash, agachar, descanso, dano e game over |
| `src/sistemas/senkai.js` | Estado crítico, tolerância, gasto, recuperação e concentração |
| `src/sistemas/combate.js` | Ataque: acerto, crítico, soco de Senkai |
| `src/sistemas/inimigos.js` | Monstros comuns |
| `src/sistemas/chefe.js` | Lobo Gigante |
| `src/sistemas/tutorial.js` | Treino com o Erik |
| `src/sistemas/dialogo.js` | Conversas e NPCs |
| `src/sistemas/texturas.js` | Desenhos dos personagens e do cenário (feitos por código) |
| `src/entidades/HeroiSprite.js` | Heróis com os sprites oficiais: 8 direções, parado/andando, mãos com Senkai |
| `src/entidades/Boneco.js` | Bonecos desenhados por código (ainda usados nos NPCs) |
| `public/assets/` | Arte do jogo (sprites dos heróis e blocos do mapa) |
| `ferramentas/arte/` | Programas em Python que geram a arte em pixel art |
| `src/ui/hud.js`, `src/ui/cartas.js` | Painel de vida/Senkai/stamina, avisos e tela de escolha |
| `index.html` | Página e estilos |

Para balancear o jogo, quase sempre basta mexer em `src/dados/` e `src/regras.js`.

Dica: com `npm run dev` rodando, aperte F12 no navegador e use `jogo.scene.getScene('Jogo')` no console para inspecionar o jogo.

## Próximos passos

- Menu inicial, login e save na nuvem com Firebase.
- Mapas desenhados no Tiled e sistema de cutscenes.
