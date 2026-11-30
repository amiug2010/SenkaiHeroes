// Login com Google e save na nuvem (Firebase).
// O save continua sendo gravado no navegador (localStorage); com login, uma cópia vai para a nuvem
// (Firestore, documento saves/{id do usuário}), e ao entrar em outro computador o save mais recente é baixado.
// As regras de segurança do Firestore garantem que cada pessoa só lê e escreve o próprio save.
// A configuração abaixo não é segredo: ela identifica o projeto e fica visível no próprio site.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDBx4eBsN7MMiUT9zlTgIcuRUQZEXQYqok',
  authDomain: 'senkai-heroes.firebaseapp.com',
  projectId: 'senkai-heroes',
  storageBucket: 'senkai-heroes.firebasestorage.app',
  messagingSenderId: '832875013756',
  appId: '1:832875013756:web:aefeebd47f9eceaf3a4bf9',
};

let auth = null, db = null, usuario = null;
const ouvintes = [];
try {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app); db = getFirestore(app);
  onAuthStateChanged(auth, u => { usuario = u; ouvintes.forEach(f => f(u)); });
} catch (e) { console.warn('Firebase indisponível:', e); }

export const usuarioAtual = () => usuario;
export function aoMudarConta(f){ ouvintes.push(f); f(usuario); }

export async function entrar(){
  if (!auth) throw new Error('Login indisponível');
  const r = await signInWithPopup(auth, new GoogleAuthProvider());
  return r.user;
}
export function sair(){ return auth ? signOut(auth) : Promise.resolve(); }

// Saves na nuvem: os saves de todos os heróis, guardados como texto (o mesmo JSON do localStorage).
// Devolve { heroi: save }. (O formato antigo, com um save só, vira o save do herói dele.)
export async function baixarSaveNuvem(){
  if (!usuario || !db) return null;
  const s = await getDoc(doc(db, 'saves', usuario.uid));
  if (!s.exists()) return null;
  try {
    const d = s.data();
    if (d.saves) return JSON.parse(d.saves);
    const um = JSON.parse(d.save); return um && um.heroi ? { [um.heroi]: um } : null;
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
      try { await setDoc(doc(db, 'saves', usuario.uid), { saves: JSON.stringify(d), quando: Date.now() }); }
      catch (e) { console.warn('Não deu para salvar na nuvem:', e); }
    }
    enviando = false;
  })();
}
