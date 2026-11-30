// Moradores e falas (provisórias).
export const NPCS = [
  { id:'robson', nome:'Robson', tex:'robson', tx:86, ty:20, falas:[
    'Ei! Você veio pelo túnel? Ninguém atravessa aquela montanha faz anos.',
    'Ouvi as pedras desabando. Pelo jeito, voltar por ali não dá mais.',
    'Eu sou o Robson. A vila nem tem nome, então todo mundo chama de Vila de Robson.',
    'Precisando levantar alguma coisa pesada, é só me chamar.' ] },
  { id:'pescador', nome:'Pescador', tex:'npc_pescador', tx:80, ty:28, falas:[
    'O mar andou agitado esses dias. Dizem que trouxe alguém pra praia do outro lado da montanha.',
    'Foi você? Então teve sorte de chegar inteiro.' ] },
  { id:'lavradora', nome:'Lavradora', tex:'npc_lavradora', tx:90, ty:28, falas:[
    'Bem-vindo! Aqui a vida é simples: planta, colhe e descansa.',
    'A fogueira da praça é de todo mundo. Pode descansar quando quiser.' ] },
  { id:'crianca', nome:'Criança', tex:'npc_crianca', tx:81, ty:20, falas:[
    'Você é um herói? Tem cara de herói.',
    'O Robson levanta uma carroça sozinho. Eu vi!' ] },
  { id:'vendedor', nome:'Armeiro', tex:'npc_vendedor', tx:91, ty:23, falas:[] },     // lojas: src/sistemas/lojas.js
  { id:'armadureira', nome:'Armadureira', tex:'npc_armadureira', tx:89, ty:20, falas:[] },
  { id:'mascate', nome:'Mascate', tex:'npc_mascate', tx:78, ty:25, falas:[] },
  { id:'erik', nome:'Erik', tex:'npc_erik', tx:80, ty:22, falas:null } // fica na vila só durante os testes
];
// Falas do Erik no treino. Cada número é uma etapa do tutorial (this.tutorial na cena).
// Curtas de propósito: os detalhes aparecem nas faixas de aviso (src/sistemas/tutorial.js).
export const FALAS_ERIK = {
  0: ['Vem cá, garoto, vou te treinar. Esse é o Senkai. Tente usá-lo para dar um soco nesse espantalho.',
      'Espaço concentra o Senkai nas mãos. Com elas brilhando, soque.'],
  1: ['Espaço para concentrar, depois soque o espantalho. Se o Senkai escapar, tente de novo.'],
  fim: ['Isso, garoto! O soco de Senkai nunca erra, e derruba até árvore.',
        'Mas cuidado: se o Senkai zerar, você fica em estado crítico e apanha em dobro.',
        'Agora o dash: botão direito. Quando pegar o jeito, venha falar comigo que eu te ensino o dash cortante.'],
  2: ['Mais uma coisa: segure Q para fechar feridas com o Senkai. Se levar um golpe no meio, a cura para.'],
  3: ['Vá treinar na floresta. E os macacos? Não adianta bater neles: derrube a árvore.',
      'O pessoal da vila anda precisando de ajuda. Depois, quando enfrentar o lobisomem da clareira, volte aqui: aí eu te ensino a sua técnica especial.']
};
