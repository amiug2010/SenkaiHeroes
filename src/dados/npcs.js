// Moradores e falas (provisórias).
// casa: em qual casa da vila o morador dorme (índice em CASAS, src/sistemas/vilaMapa.js); à noite ele entra nela.
// fixo: fica parado no lugar (quem cuida de uma barraca).
export const NPCS = [
  { id:'robson', nome:'Robson', tx:85, ty:20, casa:2, falas:[
    'Ei! Rosto novo na vila? Não lembro de ter te visto por aqui.',
    'A vila é pequena: todo mundo aqui se conhece. Por isso estranhei você.',
    'Eu sou o Robson. A vila nem tem nome, então todo mundo chama de Vila de Robson.',
    'Precisando levantar alguma coisa pesada, é só me chamar.' ] },
  { id:'pescador', nome:'Pescador', tx:75, ty:26, casa:0, falas:[
    'O lago anda cheio de peixe esses dias. Dizem que é sinal de mudança.',
    'Lembra do que eu te ensinei: no píer, espere o peixe morder e puxe na hora certa. O lago fica logo ali, ao sul da vila.' ] },
  { id:'lavradora', nome:'Lavradora', tx:81, ty:28.6, casa:4, fixo:true, falas:[
    'Bem-vindo! Aqui a vida é simples: planta, colhe e descansa.',
    'A fogueira da praça é de todo mundo. Pode descansar quando quiser.' ] },
  { id:'crianca', nome:'Criança', tx:82, ty:23, casa:4, falas:[
    'Você é um herói? Tem cara de herói.',
    'O Robson levanta uma carroça sozinho. Eu vi!' ] },
  { id:'vendedor', nome:'Armeiro', tx:89, ty:29.6, casa:5, fixo:true, falas:[] },     // lojas: src/sistemas/lojas.js
  { id:'armadureira', nome:'Armadureira', tx:92.5, ty:28.6, casa:1, fixo:true, falas:[] },
  { id:'mascate', nome:'Mascate', tx:77.5, ty:28.6, casa:6, fixo:true, falas:[] },
  { id:'curandeira', nome:'Curandeira', tx:72.5, ty:32.2, casa:3, fixo:true, falas:[
    'Sou a curandeira da vila. Corte, mordida, osso fora do lugar... eu cuido de tudo.',
    'Ferida grave não sara com Senkai, viu? Se acontecer, venha direto pra cá. Aqui ninguém paga.' ] },
];
// Quem cuida das atrações do festival (aparecem quando a vila começa a ser decorada, depois do skinwalker).
// atracao: qual atração; heroi: o herói que joga ali (os outros ouvem "você é ruim nisso").
export const NPCS_FESTIVAL = [
  { id:'taverneiro', nome:'Taverneiro', tx:95, ty:26.3, casa:6, fixo:true, atracao:'bebida' },
  { id:'atiradora', nome:'Atiradora', tx:97.3, ty:27.6, casa:6, fixo:true, atracao:'tiro' },
  { id:'marreteiro', nome:'Marreteiro', tx:100.3, ty:27.6, casa:6, fixo:true, atracao:'martelo' },
  { id:'juiz', nome:'Juiz do boxe', tx:96.4, ty:30.6, casa:6, fixo:true, atracao:'boxe' },
];
// Falas do Robson no treino. Cada número é uma etapa do tutorial (this.tutorial na cena).
// Curtas de propósito: os detalhes aparecem nas faixas de aviso (src/sistemas/tutorial.js).
export const FALAS_TREINO = {
  0: ['Antes de qualquer coisa, garoto: você sabe se defender? Vem cá, vou te treinar.',
      'Sente essa energia em volta de tudo? É o Senkai. Tente usá-lo para dar um soco naquele espantalho.',
      'Aperte o Espaço e o ataque ao mesmo tempo. Se o Senkai encaixar, é um soco de Senkai.'],
  1: ['Espaço e ataque juntos, no espantalho. Nem sempre encaixa: tente de novo até sair o soco de Senkai.', 'E de mãos vazias, hein! Com arma na mão não sai Senkai.'],
  fim: ['Isso, garoto! O soco de Senkai derruba até árvore. Às vezes ele sai fraco, ou nem sai: é treino.',
        'E o Espaço também defende: segurando, você aguenta mais. Se apertar bem na hora do golpe, é um bloqueio perfeito.',
        'Mas cuidado: se o Senkai zerar, você fica em estado crítico e apanha em dobro.',
        'Agora o dash: botão direito. Quando pegar o jeito, venha falar comigo que eu te ensino o dash cortante.'],
  2: ['Mais uma coisa: segure Q para fechar feridas com o Senkai. Se levar um golpe no meio, a cura para.'],
  3: ['Vá treinar na floresta. E os macacos? Não adianta bater neles: derrube a árvore.',
      'O pessoal da vila anda precisando de ajuda. Depois que você enfrentar o lobisomem da clareira, eu te ensino a sua técnica especial.']
};
// Falas que mudam conforme o herói: na primeira conversa com cada morador (por partida), ele comenta algo do herói.
export const FALAS_HEROI = {
  pescador: {
    xeno: 'Você é do tipo que pensa antes de agir, né? Pescaria é igual: quem tem paciência leva o peixe.',
    gatovei: 'Dizem que você acerta qualquer coisa de longe. Consegue acertar um peixe pulando?',
    kaiser: 'Você fala bonito, hein? Parece até gente da cidade grande.',
    lucas: 'Rapaz, você anda tão leve que nem os peixes te escutam chegando.',
    yone: 'Cuidado no píer, grandão! Ele é velho e range até comigo em cima.' },
  lavradora: {
    xeno: 'Você olha a horta como quem faz contas. Tá calculando quantas abóboras cabem aí?',
    gatovei: 'Se quiser treinar pontaria, espanta os corvos da minha plantação!',
    kaiser: 'Você tem cara de quem nunca pegou numa enxada, mas é educado. Isso já vale muito.',
    lucas: 'Você come que nem saco sem fundo, hein? Passa aqui no fim do dia, que sempre sobra pão.',
    yone: 'Com esses braços, você arava o campo inteiro numa tarde! Pensa nisso...' },
  crianca: {
    xeno: 'Você fala pouco, mas parece que já sabe tudo o que vai acontecer. Como faz isso?',
    gatovei: 'Me ensina a mirar? Eu nunca acerto a lata em cima do muro!',
    kaiser: 'Você é um príncipe? Fala igualzinho a um príncipe!',
    lucas: 'Me ensina a ficar quietinho igual você? Os macacos nem te veem!',
    yone: 'Você é o moço mais alto que eu já vi! Me põe no ombro?' },
  curandeira: {
    xeno: 'Nada de se arriscar à toa, viu? Nem o melhor plano evita todo arranhão.',
    gatovei: 'Quem luta de longe se machuca menos. Continue assim, que eu agradeço.',
    kaiser: 'Você cuida dos outros, eu percebo. Mas lembre de cuidar de você também.',
    lucas: 'Você vive aparecendo com o punho ralado. Bata com menos raiva, menino!',
    yone: 'Você aguenta pancada demais. Isso não quer dizer que não dói, tá?' },
};
