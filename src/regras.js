// Regras do sistema de Senkai e de combate.
export const REGRA = {
  esperaRecuperacao: 3.5,                           // segundos sem atacar nem tomar dano até o Senkai voltar (o Xeno tem a própria: 2 s)
  perdaMoedasMorte: .2, chancePerderItem: .5,      // punição ao morrer: perde 20% das moedas e tem 50% de chance de perder um item
  intervaloRecuperacao: 1, intervaloCritico: 4,     // 1 sk por segundo; no estado crítico, 1 sk a cada 4 s
  custoSoco: 2,   // gasto ao concentrar o Senkai nas mãos (perdido se dissipar)
  custoFalha: 1, reservaPct: .10, tolerancia: .5,
  chanceAcerto: .5, chanceAcertoArma: .8,                                 // ataque normal
  chanceCritico: .05, multCritico: 2,               // golpe crítico: 5% dos golpes que acertam, dano em dobro
  chanceConcentrar: .5, tempoConcentrar: .45, duracaoSenkaiMaos: 3, // o Senkai nas mãos some depois de 3 s       // Espaço concentra o Senkai nas mãos: 50% de chance; falhar gasta 1 sk
  respawnArvore: 40,
  vidaPorSk: 5, skPorSegCura: 1, sobraReservaCura: .2,   // cura de Senkai (segurando Q): 5 de vida por sk, 1 sk por segundo; para quando a reserva chega a 0,2 sk
  limiteCritico: .1,                                // o Senkai pode chegar a 0 sem crítico; o estado crítico começa em -0,1 sk
  vidaCritica: 10,                                  // abaixo disso: estado crítico
  danoBase: f => 4 + f*2, multRevestido: 1.8, reducaoPorR: .02,
  velocidade: v => (90 + v*15)*.8, multAgachado: .5, alcanceAgachado: .55,
  staminaMax: 100, custoDash: 25, custoDashSk: 1, janelaDashCortante: .3, janelaDashPrimeiro: .1, larguraCorte: 40, alcanceSocoFinal: 58, multDistCortante: 1.5, sobraReserva: .1, multDanoCritico: 2, empurraoInvestida: 760, duracaoEmpurrao: .35, atordoaHeroi: 1, duracaoCriticoSenkai: 10, chanceDashCortante: .5, chanceDashCortanteSenkai: .75, chanceDashCortanteArma: .75, atordoaDashCortante: 1, recStamina: 22, esperaStamina: .8, velDash: 640, duracaoDash: .16,
  // soco de Senkai: Espaço + ataque juntos (até 0,1 s de diferença). 1/3 erra, 1/3 acerta normal (1 sk), 1/3 acerta com Senkai (2 sk)
  yonePvpDelay: .3, yonePvpRecarga: .5,   // o golpe do Yone (em todo o jogo) sai 0,3 s depois do botão; depois que ele bate, mais 0,5 s até o próximo
  janelaSocoSenkaiToque: 1.5, janelaDashToque: .5,   // celular: Senkai "arma" o próximo ataque ou dash por 1,5 s; ataque até 0,5 s depois do dash = dash cortante
  janelaSocoSenkai: .1, chanceSocoErro: 1/3, chanceSocoNormal: 1/3, custoSocoNormal: 1, custoSocoSenkai: 2,
  // dash cortante de Senkai: Espaço + ataque + dash juntos. 40% erra, 30% acerta normal (2 sk), 30% acerta com Senkai (3 sk)
  chanceDashSkErro: .4, chanceDashSkNormal: .3, custoDashSkNormal: 2, custoDashSkSenkai: 3,
  // block: segurar Espaço tira 30% do dano; apertar Espaço na hora do golpe (até 0,08 s) é o perfect block, que tira 80%
  reducaoBlock: .3, reducaoPerfect: .8, janelaPerfect: .08, esperaPerfect: .35,   // (Espaço apertado de novo antes de .35 s: sem perfect block — anti-spam)
  descansoCampo: 10, vidaDescansoCampo: .5   // descanso fora da fogueira: 10 s, devolve o Senkai e até 50% da vida
};

// Senkai reserva do herói (usado no estado crítico): 10% do Senkai máximo, ou um valor fixo (reservaSk, ex.: Xeno 1,1 sk)
export const reservaMax = h => h.reservaSk != null ? h.reservaSk : h.sk*REGRA.reservaPct;
