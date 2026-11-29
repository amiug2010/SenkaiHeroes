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
  { id:'vendedor', nome:'Vendedor', tex:'npc_vendedor', tx:91, ty:23, falas:[
    'A loja ainda não abriu. Volta outro dia!' ] },
  { id:'erik', nome:'Erik', tex:'npc_erik', tx:80, ty:22, falas:null } // fica na vila só durante os testes
];
export const FALAS_ERIK = {
  0: ['Vem cá, garoto, vou te treinar. Esse é o Senkai. Tente usá-lo para dar um soco nesse espantalho.'],
  1: ['Vamos, garoto. Aperte Espaço para concentrar o Senkai nas mãos e depois soque o espantalho.'],
  fim: ['Isso, garoto! Sentiu o Senkai correndo pelo punho?', 'Concentrar o Senkai nem sempre dá certo. Quando ele escapa, você perde um pouco de energia.',
        'Concentrar gasta 2 sk na hora. Se não usar logo, o Senkai some e você perde essa energia. Se o Senkai zerar, você entra em estado crítico.',
        'Agora aprenda a esquivar. Clique com o botão direito do mouse para dar um dash na direção em que estiver andando. Não gasta Senkai, só fôlego.',
        'E um truque: se atacar junto com o dash, às vezes o golpe corta tudo pelo caminho. Com o Senkai nas mãos, isso acontece mais vezes.'],
  2: ['Antes de ir, mais uma coisa. O Senkai também serve para fechar feridas.',
      'Aperte Q e se concentre: durante 3 segundos você gasta 3 sk e recupera 20 de vida.',
      'Mas preste atenção: se levar um golpe no meio, a cura para. E no estado crítico ela não funciona, aí só descansando.'],
  3: ['Vá treinar com os monstros da floresta. E não gaste todo o seu Senkai de uma vez.']
};
