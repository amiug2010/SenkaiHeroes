// Monstros e quantos aparecem em cada região.
export const MONSTROS = {
  geleia: { nome:'Geleia',  tex:'slime', vida:30, dano:10, vel:68,  raio:13, alcance:230, peso:1 },
  lobo:   { nome:'Lobo',    tex:'lobo',  vida:22, dano:8,  vel:112, raio:12, alcance:290, peso:1 },
  golem:  { nome:'Golem',   tex:'golem', vida:80, dano:18, vel:38,  raio:18, alcance:200, peso:.35 },
  chefe:  { nome:'Lobo Gigante', tex:'loboGigante', vida:350, dano:14, vel:95, raio:30, alcance:9999, peso:.08, danoInvestida:22, velInvestida:520 }
};
export const ZONAS = { praia: { geleia: 7, lobo: 3 }, floresta: { lobo: 9, golem: 6, geleia: 4 } };
