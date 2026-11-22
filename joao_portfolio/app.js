// CONFIGURAÇÃO: substitua pelos dados do seu projeto Firebase.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, collection, addDoc, query, orderBy,
  onSnapshot, serverTimestamp, getDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "COLOQUE_SUA_API_KEY",
  authDomain: "SEU-PROJETO.firebaseapp.com",
  projectId: "SEU-PROJETO",
  storageBucket: "SEU-PROJETO.appspot.com",
  messagingSenderId: "SEU_SENDER_ID",
  appId: "SEU_APP_ID"
};

// Cole aqui o UID da sua conta depois de criar seu cadastro.
// O mesmo UID também deve ser colocado em firestore.rules.
const ADMIN_UID = "COLOQUE_AQUI_SEU_UID";

const configured = !Object.values(firebaseConfig).some(v => String(v).startsWith("COLOQUE") || String(v).startsWith("SEU-"));
let auth, db;
if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} else {
  console.warn("Configure o Firebase em app.js antes de usar cadastro, login e chat.");
}

const $ = id => document.getElementById(id);
const feedback = (message, error=false) => {
  if ($("feedback")) { $("feedback").textContent=message; $("feedback").style.color=error?"#dc4545":"var(--primary)"; }
};
let authMode="login";
if ($("tab-login")) {
  const setMode = mode => {
    authMode=mode;
    $("tab-login").classList.toggle("active",mode==="login");
    $("tab-cadastro").classList.toggle("active",mode==="cadastro");
    $("confirm-wrap").hidden=mode!=="cadastro";
    $("submit-auth").textContent=mode==="login"?"Entrar":"Criar minha conta";
    $("esqueci").hidden=mode!=="login";
    $("senha").autocomplete=mode==="login"?"current-password":"new-password";
    feedback("");
  };
  $("tab-login").addEventListener("click",()=>setMode("login"));
  $("tab-cadastro").addEventListener("click",()=>setMode("cadastro"));
  $("form-auth").addEventListener("submit",async e=>{
    e.preventDefault();
    if(!configured){feedback("O Firebase ainda não foi configurado. Siga o README do projeto.",true);return;}
    const email=$("email").value.trim(), password=$("senha").value;
    const btn=$("submit-auth");btn.disabled=true;feedback("Aguarde...");
    try{
      if(authMode==="cadastro"){
        if(password!==$("confirmar").value) throw new Error("As senhas não coincidem.");
        if(password.length<8) throw new Error("Use uma senha com pelo menos 8 caracteres.");
        const credential=await createUserWithEmailAndPassword(auth,email,password);
        await sendEmailVerification(credential.user);
        await setDoc(doc(db,"conversations",credential.user.uid),{userUid:credential.user.uid,email:credential.user.email,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),lastMessage:""});
        feedback("Conta criada! Confira seu e-mail e confirme o endereço antes de entrar.");
        await signOut(auth);
      }else{
        const credential=await signInWithEmailAndPassword(auth,email,password);
        if(!credential.user.emailVerified){await sendEmailVerification(credential.user);await signOut(auth);throw new Error("Confirme seu e-mail pelo link enviado. Reenviamos a confirmação.");}
        location.href="chat.html";
      }
    }catch(err){feedback(friendlyError(err),true);}
    finally{btn.disabled=false;}
  });
  $("esqueci").addEventListener("click",async()=>{
    if(!configured){feedback("Configure o Firebase primeiro.",true);return;}
    const email=$("email").value.trim();if(!email){feedback("Digite seu e-mail no campo acima.",true);return;}
    try{await sendPasswordResetEmail(auth,email);feedback("Se esse e-mail estiver cadastrado, você receberá instruções para redefinir a senha.");}catch(err){feedback(friendlyError(err),true);}
  });
}
function friendlyError(err){
  const map={"auth/email-already-in-use":"Este e-mail já possui cadastro.","auth/invalid-email":"E-mail inválido.","auth/invalid-credential":"E-mail ou senha incorretos.","auth/weak-password":"A senha precisa ter pelo menos 8 caracteres.","auth/too-many-requests":"Muitas tentativas. Aguarde um pouco e tente novamente.","auth/network-request-failed":"Falha de conexão. Verifique sua internet."};
  return map[err.code]||err.message||"Não foi possível concluir. Tente novamente.";
}

if($("sair")) $("sair").addEventListener("click",async()=>{if(auth)await signOut(auth);location.href="login.html";});

if($("message-form") && !configured){
  $("messages").innerHTML="<div class=\"welcome-message\"><h2>Configure o Firebase</h2><p>Preencha os dados no arquivo app.js e publique as regras do Firestore conforme o README.txt.</p></div>";
  $("message-input").disabled=true;$("message-form").querySelector("button").disabled=true;
}

if($("message-form") && configured){
  let currentUser=null, activeUid=null, stopMessages=null, stopConversations=null;
  const messagesEl=$("messages");
  function showMessages(items){
    messagesEl.innerHTML="";
    if(!items.length){messagesEl.innerHTML='<div class="welcome-message"><div class="welcome-icon">✦</div><h2>Olá! Que bom ter você por aqui.</h2><p>Envie uma mensagem para começar a conversa.</p></div>';return;}
    items.forEach(item=>{
      const bubble=document.createElement("article");
      bubble.className="bubble"+(item.senderUid===currentUser.uid?" mine":"");
      const p=document.createElement("p");p.textContent=item.text;
      const time=document.createElement("time");
      time.textContent=item.createdAt?.toDate?item.createdAt.toDate().toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"}):"Enviando...";
      bubble.append(p,time);messagesEl.appendChild(bubble);
    });
    messagesEl.scrollTop=messagesEl.scrollHeight;
  }
  function openConversation(uid,email){
    activeUid=uid;
    $("chat-title").textContent=uid===ADMIN_UID?"Conversa com "+email:"Conversa com "+(email||"visitante");
    $("chat-subtitle").textContent=uid===ADMIN_UID?"Sua conversa com o visitante":"Mensagens privadas";
    if(stopMessages)stopMessages();
    stopMessages=onSnapshot(query(collection(db,"conversations",uid,"messages"),orderBy("createdAt","asc")),snap=>showMessages(snap.docs.map(d=>d.data())),err=>{$("chat-feedback").textContent="Não foi possível carregar as mensagens: "+err.message;});
    document.querySelectorAll(".conversation-item").forEach(el=>el.classList.toggle("selected",el.dataset.uid===uid));
  }
  onAuthStateChanged(auth,async user=>{
    if(!user){location.href="login.html";return;}
    if(!user.emailVerified){await signOut(auth);location.href="login.html";return;}
    currentUser=user;$("user-label").textContent=user.email;
    if(user.uid===ADMIN_UID){
      $("chat-subtitle").textContent="Painel do administrador — selecione uma conversa";
      stopConversations=onSnapshot(query(collection(db,"conversations"),orderBy("updatedAt","desc")),snap=>{
        const list=$("conversation-list");list.innerHTML="";
        snap.docs.filter(d=>d.id!==ADMIN_UID).forEach(d=>{
          const data=d.data(),b=document.createElement("button");b.type="button";b.className="conversation-item";b.dataset.uid=d.id;
          const avatar=document.createElement("span");avatar.className="conversation-avatar";avatar.textContent=(data.email||"U").charAt(0).toUpperCase();
          const info=document.createElement("span"),strong=document.createElement("strong"),small=document.createElement("small");
          strong.textContent=data.email||"Usuário";small.textContent=data.lastMessage||"Nenhuma mensagem ainda";info.append(strong,small);b.append(avatar,info);b.addEventListener("click",()=>openConversation(d.id,data.email));list.append(b);
        });
        if(!list.children.length)list.innerHTML='<p class="chat-hint">Ainda não há usuários cadastrados.</p>';
      },err=>{$("chat-feedback").textContent="Erro ao listar conversas. Confira as regras do Firestore.";});
    }else{
      const ref=doc(db,"conversations",user.uid), snap=await getDoc(ref);
      if(!snap.exists())await setDoc(ref,{userUid:user.uid,email:user.email,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),lastMessage:""});
      const b=document.createElement("div");b.className="conversation-item selected";b.innerHTML='<span class="conversation-avatar">JP</span><span><strong>João P.</strong><small>Sua conversa privada</small></span>';$("conversation-list").replaceChildren(b);
      openConversation(user.uid,"João P.");
    }
  });
  $("message-form").addEventListener("submit",async e=>{
    e.preventDefault();const text=$("message-input").value.trim();if(!text||!currentUser||!activeUid)return;
    const targetUid=currentUser.uid===ADMIN_UID?activeUid:currentUser.uid;
    $("message-input").value="";$("chat-feedback").textContent="";
    try{
      await addDoc(collection(db,"conversations",targetUid,"messages"),{text,senderUid:currentUser.uid,senderEmail:currentUser.email,createdAt:serverTimestamp()});
      await setDoc(doc(db,"conversations",targetUid),{lastMessage:text,updatedAt:serverTimestamp()},{merge:true});
    }catch(err){$("chat-feedback").textContent="Não foi possível enviar. Confira a configuração e as regras do Firebase."; $("message-input").value=text;}
  });
}
