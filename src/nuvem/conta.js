// Login com Google e save na nuvem (Firebase).
// O save continua sendo gravado no navegador (localStorage); com login, uma cópia vai para a nuvem
// (Firestore, documento saves/{id do usuário}), e ao entrar em outro computador o save mais recente é baixado.
// As regras de segurança do Firestore garantem que cada pessoa só lê e escreve o próprio save.
// A configuração abaixo não é segredo: ela identifica o projeto e fica visível no próprio site.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDBx4eBsN7MMiUT9zlTgIcuRUQZEXQYqok',
  authDomain: 'senkai-heroes.firebaseapp.com',
  projectId: 'senkai-heroes',
  storageBucket: 'senkai-heroes.firebasestorage.app',
  messagingSenderId: '832875013756',
  appId: '1:832875013756:web:aefeebd47f9eceaf3a4bf9',
};

let auth = null, db = null, usuario = null;
// resolve quando o Firebase disser se há alguém logado (para a tela de carregamento esperar)
let avisarPronta; export const contaPronta = new Promise(ok => { avisarPronta = ok; });
export let appFirebase = null;   // (o modo online, src/nuvem/online.js, usa o mesmo app)
const ouvintes = [];
try {
  const app = appFirebase = initializeApp(firebaseConfig);
  auth = getAuth(app); db = getFirestore(app);
  onAuthStateChanged(auth, u => { usuario = u; ouvintes.forEach(f => f(u)); avisarPronta(u); });
} catch (e) { console.warn('Firebase indisponível:', e); avisarPronta(null); }

export const usuarioAtual = () => usuario;
export function aoMudarConta(f){ ouvintes.push(f); f(usuario); }

export async function entrar(){
  if (!auth) throw new Error('Login indisponível');
  const r = await signInWithPopup(auth, new GoogleAuthProvider());
  return r.user;
}
export function sair(){ return auth ? signOut(auth) : Promise.resolve(); }

// Versão dos saves: mudar este número reinicia os saves de todo mundo (veja src/sistemas/save.js).
export const VERSAO_SAVE = 6;   // 3: reinício geral de dezembro de 2026; 4: outro reinício geral (03/12/2026); 5: só os saves (03/12/2026); 6: só os saves (18/12/2026, arte nova)
export const VERSAO_CONQUISTAS = 4;   // conquistas e ranking: mudar este número zera os dois

// Saves na nuvem: os saves de todos os heróis, guardados como texto (o mesmo JSON do localStorage).
// Devolve { heroi: save }. (O formato antigo, com um save só, vira o save do herói dele.)
export async function baixarSaveNuvem(){
  if (!usuario || !db) return null;
  const s = await getDoc(doc(db, 'saves', usuario.uid));
  if (!s.exists()) return null;
  try {
    const d = s.data();
    if ((d.versao || 0) !== VERSAO_SAVE) return null;   // save de antes do último reinício geral: não vale mais
    return d.saves ? JSON.parse(d.saves) : null;
  } catch { return null; }
}

let pendente = null, enviando = false;
// Envia os saves { heroi: save } (sem esperar). Se vários envios vierem em seguida, só o último vai.
export function enviarSaveNuvem(dados){
  if (!usuario || !db) return;
  pendente = dados;
  if (enviando) return;
  enviando = true;
  (async () => {
    while (pendente) {
      const d = pendente; pendente = null;
      try { await setDoc(doc(db, 'saves', usuario.uid), { saves: JSON.stringify(d), versao: VERSAO_SAVE, quando: Date.now() }); }
      catch (e) { console.warn('Não deu para salvar na nuvem:', e); }
    }
    enviando = false;
  })();
}

// ---------- ranking ----------
// Cada jogador com login tem uma linha no ranking (coleção ranking/{id do usuário}): nome, pontos e resumo.
// Pontos: 10 por conquista + a soma dos níveis de todos os heróis. Qualquer um pode ler; só o dono escreve.
let ultimoRanking = '', rankingBloqueado = false;
export async function enviarRanking(r){
  if (!usuario || !db || rankingBloqueado) return;
  const linha = { nome: (usuario.displayName || 'Jogador').split(' ')[0].slice(0, 20), ...r };
  const chave = JSON.stringify(linha); if (chave === ultimoRanking) return;
  ultimoRanking = chave;
  try { await setDoc(doc(db, 'ranking', usuario.uid), { ...linha, versao: VERSAO_CONQUISTAS, quando: Date.now() }); }
  catch (e) { ultimoRanking = ''; if (e && e.code === 'permission-denied') rankingBloqueado = true; console.warn('Não deu para enviar ao ranking:', e); }
}
export async function lerRanking(n = 20){
  if (!db) return [];
  const q = query(collection(db, 'ranking'), orderBy('pontos', 'desc'), limit(300));
  const r = await getDocs(q);
  return r.docs.map(d => ({ id: d.id, voce: usuario && d.id === usuario.uid, ...d.data() }))
    .filter(l => (l.versao || 0) === VERSAO_CONQUISTAS).slice(0, n);   // linhas de antes do último reinício geral não contam
}
