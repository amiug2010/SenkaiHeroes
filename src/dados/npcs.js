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
// Falas do Erik no treino. Cada número é uma etapa do tutorial (this.tutorial na cena).
// Mantenha os números e as teclas iguais às regras de src/regras.js.
export const FALAS_ERIK = {
  // 0: primeiro encontro (libera o Senkai)
  0: ['Vem cá, garoto, vou te treinar. Esse é o Senkai. Tente usá-lo para dar um soco nesse espantalho.',
      'Aperte Espaço para concentrar o Senkai nas mãos. Quando elas brilharem, soque o espantalho com o botão esquerdo do mouse ou com J.'],
  // 1: lembrete, se falar com ele antes de acertar o espantalho
  1: ['Vamos, garoto. Espaço para concentrar o Senkai, e com as mãos brilhando, soque o espantalho.',
      'Nem sempre dá certo de primeira. Se o Senkai escapar, tente de novo.'],
  // fim: depois do soco de Senkai no espantalho (libera o dash)
  fim: ['Isso, garoto! Sentiu o Senkai correndo pelo punho?',
        'Concentrar dá certo só metade das vezes. Quando dá, gasta 2 sk na hora; quando escapa, você perde 1 sk.',
        'O Senkai fica nas mãos por 3 segundos. Se não usar, ele some e a energia vai junto. Mas o soco de Senkai nunca erra, e derruba até árvore.',
        'Só não dá para revestir as mãos segurando uma arma.',
        'Cuidado: se o Senkai zerar, você entra em estado crítico. Nele você apanha em dobro, e se a reserva acabar, desmaia. Descanse, ou aguente 10 segundos até o Senkai voltar ao normal.',
        'Agora aprenda a esquivar. Botão direito do mouse: um dash na direção do cursor. Não gasta Senkai, só fôlego.',
        'E um truque: ataque e dê o dash logo em seguida, ou dê o dash e ataque na mesma hora. Às vezes o golpe corta tudo pelo caminho e termina num soco.',
        'Esse dash cortante gasta 1 sk e deixa quem você acertar tonto por um instante. Com o Senkai nas mãos, ele dá certo mais vezes.'],
  // 2: segunda conversa depois do treino (libera a cura)
  2: ['Antes de ir, mais uma coisa. O Senkai também serve para fechar feridas.',
      'Aperte Q e se concentre: durante 3 segundos você gasta 3 sk e recupera 20 de vida. Quando a vida enche, a cura para sozinha.',
      'Levar um golpe ou descansar interrompe a cura. E no estado crítico ela não funciona.',
      'Dá para curar e concentrar mesmo sem Senkai suficiente, mas a falta sai da sua reserva e você cai no estado crítico. Pense bem antes.'],
  // 3: conselho final
  3: ['Vá treinar com os monstros da floresta. E não gaste todo o seu Senkai de uma vez.',
      'Ah, e cuidado com os macacos nas árvores. Não adianta bater neles: derrube a árvore.']
};
