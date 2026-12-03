import { defineConfig } from 'vite';
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

// Aplicativo (PWA): depois de montar o jogo, escreve dist/sw.js com a lista de TODOS os arquivos do jogo.
// O service worker guarda essa lista no celular, e o jogo abre mesmo sem internet (o modo solo funciona offline).
// A versão é um resumo do conteúdo: mudou qualquer arquivo, o celular baixa a versão nova na próxima vez que abrir com internet.
function appOffline(){
  let saida = 'dist';
  return {
    name: 'senkai-app-offline',
    apply: 'build',
    configResolved(c){ saida = c.build.outDir; },
    closeBundle(){
      const modelo = readFileSync('src/sw-modelo.js', 'utf8');
      const lista = [];
      const andar = pasta => {
        for (const nome of readdirSync(pasta).sort()) {
          const f = join(pasta, nome);
          if (statSync(f).isDirectory()) { andar(f); continue; }
          const rel = relative(saida, f).split('\\').join('/');
          if (rel !== 'sw.js' && rel !== 'versao.json') lista.push(rel);
        }
      };
      andar(saida);
      // versão do jogo (tudo menos a página): vai escrita na página e em versao.json; o lobby compara as duas
      // para mostrar o botão "Baixar atualizações novas" (src/main.js)
      const hJogo = createHash('sha1').update(modelo);
      for (const rel of lista) if (rel !== 'index.html') hJogo.update(rel).update(readFileSync(join(saida, rel)));
      const versaoJogo = hJogo.digest('hex').slice(0, 12);
      const pag = join(saida, 'index.html');
      writeFileSync(pag, readFileSync(pag, 'utf8').replace('__VERSAO_JOGO__', versaoJogo));
      writeFileSync(join(saida, 'versao.json'), JSON.stringify({ versao: versaoJogo }));
      const arquivos = [], hash = createHash('sha1').update(modelo);
      for (const rel of lista) { arquivos.push(rel); hash.update(rel).update(readFileSync(join(saida, rel))); }
      writeFileSync(join(saida, 'sw.js'), modelo.replace("'__VERSAO__'", JSON.stringify(hash.digest('hex').slice(0, 12))).replace('__ARQUIVOS__;', JSON.stringify(['./', ...arquivos]) + ';'));
    },
  };
}

// base './' deixa o jogo funcionar em qualquer endereço (GitHub Pages, itch.io).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 }, // o Phaser sozinho já passa de 1 MB
  server: { open: true },
  plugins: [appOffline()],
});
