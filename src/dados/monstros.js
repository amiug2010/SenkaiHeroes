// Monstros e quantos aparecem em cada região.
export const MONSTROS = {
  lobo:     { nome:'Lobo',      tex:'lobo',     vida:16, dano:6,  vel:105, raio:12, alcance:260, peso:1 },
  loboAlfa: { nome:'Lobo alfa', tex:'loboAlfa', vida:24, dano:9,  vel:115, raio:12, alcance:300, peso:.9 },
  cobra:    { nome:'Cobra',     tex:'cobra',    vida:14, dano:5,  vel:52,  raio:11, alcance:220, peso:1, danoBote:8, velBote:360, alcanceBote:120 },
  golem:  { nome:'Golem',   tex:'golem', vida:80, dano:18, vel:38,  raio:18, alcance:200, peso:.35 },
  chefe:  { nome:'Lobo Gigante', tex:'loboGigante', vida:350, dano:14, vel:95, raio:30, alcance:9999, peso:.08, danoInvestida:22, velInvestida:520 }
};
// As geleias (só de teste) saíram: a cada 3 removidas entrou 1 lobo comum. Os lobos alfa ficaram em menor número.
export const ZONAS = { praia: { lobo: 2, loboAlfa: 1, cobra: 2 }, floresta: { lobo: 1, loboAlfa: 4, golem: 6, cobra: 4 } };
