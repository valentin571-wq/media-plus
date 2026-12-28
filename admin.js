import {initializeApp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {getFirestore,collection,doc,getDoc,getDocs,addDoc,updateDoc,deleteDoc,setDoc,query,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const cfg={apiKey:"AIzaSyCEKB5jui_MXVjIkWn-8Lr2dNMV0ko-wLg",authDomain:"media-plus-ad6aa.firebaseapp.com",projectId:"media-plus-ad6aa",messagingSenderId:"79154415582",appId:"1:79154415582:web:bde76515216f8f57c37f4"};
const app=initializeApp(cfg),auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
let articles=[],filter="all";
function msg(id,s,bad=false){$(id).textContent=s;$(id).classList.toggle("is-error",bad)}
function aiStatus(s,loading=false,bad=false){msg("aiMessage",s,bad);$("aiMessage").classList.toggle("ai-loading",loading)}
function date(v){if(v?.toDate)v=v.toDate();if(!v)return "";v=v instanceof Date?v:new Date(v);return isNaN(v)? "":new Intl.DateTimeFormat("ro-RO",{day:"2-digit",month:"short",year:"numeric"}).format(v)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function lock(on){$("articleForm").querySelectorAll("input,textarea,select,button").forEach(x=>x.disabled=on)}
function fresh(){$("articleForm").reset();$("articleId").value="";$("articleAuthor").value="REDACȚIA MEDIA PLUS";$("editorTitle").textContent="Articol nou";$("statusBadge").textContent="DRAFT";$("unpublishButton").hidden=true;$("deleteButton").hidden=true;msg("editorMessage","");lock(false)}
function edit(a){$("articleId").value=a.id;$("articleTitle").value=a.title||"";$("articleExcerpt").value=a.excerpt||"";$("articleCategory").value=a.category||"Actualitate";$("articleAuthor").value=a.author||"REDACȚIA MEDIA PLUS";$("articleBody").value=a.body||a.content||"";$("articleImage").value=a.imageUrl||"";$("articleImageSource").value=a.imageSourceUrl||"";$("articleImageAlt").value=a.imageAlt||"";$("articleSources").value=(a.sourceUrls||[]).join("\n");$("editorTitle").textContent="Editează articol";$("statusBadge").textContent=a.status==="published"?"PUBLICAT":"DRAFT";$("unpublishButton").hidden=a.status!=="published";$("deleteButton").hidden=false;msg("editorMessage","");lock(false)}
function render(){
  const rows=articles.filter(a=>filter==="all"||a.status===filter);
  $("articleList").innerHTML=rows.length?rows.map(a=>{
    const statusLabel=a.status==="published"?"PUBLICAT":a.status==="rejected"?"RESPINS":"DRAFT";
    const statusClass=a.status==="published"?"published":a.status==="rejected"?"rejected":"draft";
    const actions=a.status==="draft"
      ? '<div class="admin-quick-actions"><button type="button" class="quick-approve" data-action="approve" data-id="'+esc(a.id)+'">APROBĂ ȘI PUBLICĂ</button><button type="button" class="quick-reject" data-action="reject" data-id="'+esc(a.id)+'">RESPINGE</button></div>'
      : '';
    return '<div class="admin-article-item"><button type="button" class="admin-article-open" data-open-id="'+esc(a.id)+'"><span class="admin-item-status '+statusClass+'">'+statusLabel+'</span><strong>'+esc(a.title||"Fără titlu")+'</strong><small>'+esc(a.category||"Actualitate")+' · '+esc(date(a.updatedAt||a.publishedAt||a.createdAt))+'</small></button>'+actions+'</div>';
  }).join(""):'<p class="hint admin-empty">Nu există articole.</p>';
  $("articleList").querySelectorAll("[data-open-id]").forEach(b=>b.onclick=()=>{const a=articles.find(x=>x.id===b.dataset.openId);if(a)edit(a)});
  $("articleList").querySelectorAll('[data-action="approve"]').forEach(b=>b.onclick=()=>quickApprove(b.dataset.id));
  $("articleList").querySelectorAll('[data-action="reject"]').forEach(b=>b.onclick=()=>quickReject(b.dataset.id));
}
async function quickApprove(id){
  const a=articles.find(x=>x.id===id);if(!a||a.status!=="draft")return;
  if(!confirm("Aprobi și publici acest articol?"))return;
  try{await updateDoc(doc(db,"articles",id),{status:"published",publishedAt:serverTimestamp(),updatedAt:serverTimestamp()});await reload();msg("editorMessage","Articol aprobat și publicat.");}
  catch(e){console.error(e);msg("editorMessage","Nu am putut publica articolul. Verifică regulile Firestore.",true)}
}
async function quickReject(id){
  const a=articles.find(x=>x.id===id);if(!a||a.status!=="draft")return;
  if(!confirm("Respinge acest articol? Va fi păstrat în CMS, dar nu va apărea pe site."))return;
  try{await updateDoc(doc(db,"articles",id),{status:"rejected",updatedAt:serverTimestamp()});await reload();msg("editorMessage","Articol respins. A rămas în arhiva redacției.");}
  catch(e){console.error(e);msg("editorMessage","Nu am putut respinge articolul. Verifică regulile Firestore.",true)}
}
async function reload(){const s=await getDocs(collection(db,"articles"));articles=s.docs.map(d=>({id:d.id,...d.data()}));render()}
async function loadEngineConfig(){
  try{
    const snap=await getDoc(doc(db,"engine","config"));
    const c=snap.exists()?snap.data():{};
    $("engineArticlesPerDay").value=c.articlesPerDay||3;
    $("engineGenerationTimes").value=(c.generationTimes||["09:00","14:00","19:00"]).join(", ");
    $("engineCategories").value=(c.categories||["Actualitate","Business","Tehnologie"]).join(", ");
    setEngineStatus(!!c.enabled);
    msg("engineMessage",snap.exists()?"Configurația motorului a fost încărcată.":"Motorul nu este configurat încă. Salvează setările pentru a crea configurația.");
  }catch(e){
    console.error(e);
    msg("engineMessage","Nu pot citi engine/config. Verifică regulile Firestore.",true);
  }
}
function setEngineStatus(on){
  const el=$("engineStatus");
  el.textContent=on?"ACTIV":"OPRIT";
  el.classList.toggle("running",on);
  el.classList.toggle("paused",!on);
}
function readEngineForm(){
  const n=Number($("engineArticlesPerDay").value);
  if(!Number.isInteger(n)||n<1||n>10)throw new Error("Numărul de articole trebuie să fie între 1 și 10.");
  const times=$("engineGenerationTimes").value.split(",").map(x=>x.trim()).filter(Boolean);
  if(!times.length||times.some(x=>!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(x)))throw new Error("Ore invalide. Folosește formatul HH:MM, de exemplu 09:00, 14:00.");
  const uniqueTimes=[...new Set(times)].sort();
  const categories=$("engineCategories").value.split(",").map(x=>x.trim()).filter(Boolean);
  if(!categories.length)throw new Error("Adaugă cel puțin o categorie.");
  return {articlesPerDay:n,generationTimes:uniqueTimes,categories,timezone:"Europe/Bucharest"};
}
async function saveEngine(enabled){
  try{
    const settings=readEngineForm();
    const buttonIds=["engineSaveButton","engineStartButton","engineStopButton"];
    buttonIds.forEach(id=>$(id).disabled=true);
    await setDoc(doc(db,"engine","config"),{
      ...settings,enabled:!!enabled,updatedAt:serverTimestamp()
    },{merge:true});
    setEngineStatus(!!enabled);
    msg("engineMessage",enabled?"Motor AI PORNIT. Va genera la următoarele ore configurate.":"Configurația a fost salvată. Motorul AI este OPRIT.");
  }catch(e){
    console.error(e);
    msg("engineMessage",e.message||"Nu am putut salva configurația. Verifică regulile Firestore.",true);
  }finally{
    ["engineSaveButton","engineStartButton","engineStopButton"].forEach(id=>$(id).disabled=false);
  }
}

async function generateArticle(){
  const topic = $("aiTopic").value.trim();
  const category = $("aiCategory").value;
  if(!topic){msg("aiMessage","Introdu subiectul articolului.",true);return}
  const user = auth.currentUser;
  if(!user){msg("aiMessage","Sesiunea a expirat. Autentifică-te din nou.",true);return}
  const button = $("aiGenerateButton");
  button.disabled = true;
  aiStatus("Cercetare web și redactare în curs. Poate dura până la 2 minute…",true);
  try{
    const token = await user.getIdToken(true);
    const response = await fetch("https://hailatuns.ro/media-plus-generate.php",{
      method:"POST",
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
      body:JSON.stringify({topic,category})
    });
    const responseText = await response.text();
    let result = null;
    try{result=JSON.parse(responseText)}catch{
      const excerpt = responseText.replace(/<[^>]*>/g," ").replace(/\\s+/g," ").trim().slice(0,500);
      throw new Error("Răspuns PHP non-JSON (HTTP "+response.status+"). "+(excerpt||"Răspuns gol. Verifică erorile PHP în Hostico."));
    }
    if(!response.ok || !result.ok) throw new Error((result.error||("Eroare HTTP "+response.status))+(result.firebase_http_status?" | Firebase HTTP "+result.firebase_http_status:"")+(result.firebase_error?" | "+result.firebase_error:""));
    const title = String(result.title||"").trim();
    const excerpt = String(result.excerpt||"").trim();
    const body = String(result.body||"").trim();
    if(!title || !body) throw new Error("Generatorul nu a returnat titlul și corpul articolului în formatul așteptat.");
    $("articleId").value = "";
    $("articleTitle").value = title || topic;
    $("articleExcerpt").value = excerpt;
    $("articleCategory").value = category;
    $("articleAuthor").value = "REDACȚIA MEDIA PLUS";
    $("articleBody").value = body;
    $("articleImage").value = "";
    $("articleImageSource").value = "";
    $("articleImageAlt").value = "";
    // Sursele rămân în răspunsul tehnic pentru verificare, dar nu sunt copiate în câmpurile editorului.
    $("articleSources").value = "";
    $("editorTitle").textContent = "Articol AI — verifică înainte de salvare";
    $("statusBadge").textContent = "DRAFT";
    $("unpublishButton").hidden = true;
    $("deleteButton").hidden = true;
    msg("editorMessage","Articol generat. Verifică titlul, textul și sursele, apoi salvează ca draft.");
    aiStatus("Articol generat cu succes. Titlul, subtitlul și textul au fost separate automat.",false,false);
    $("articleTitle").focus();
  }catch(e){
    console.error("AI generation error:",e);
    aiStatus("Eroare la generare: "+e.message,false,true);
  }finally{
    button.disabled = false;
  }
}

async function save(status){const title=$("articleTitle").value.trim(),body=$("articleBody").value.trim(),id=$("articleId").value;if(!title||!body){msg("editorMessage","Completează titlul și conținutul.",true);return}const sources=$("articleSources").value.split("\n").map(x=>x.trim()).filter(Boolean);try{for(const u of sources)if(!["http:","https:"].includes(new URL(u).protocol))throw Error("URL invalid");}catch{msg("editorMessage","Verifică linkurile surselor (HTTP/HTTPS).",true);return}const data={title,body,excerpt:$("articleExcerpt").value.trim(),category:$("articleCategory").value,author:$("articleAuthor").value.trim()||"REDACȚIA MEDIA PLUS",imageUrl:$("articleImage").value.trim(),imageSourceUrl:$("articleImageSource").value.trim(),imageAlt:$("articleImageAlt").value.trim(),sourceUrls:sources,status,updatedAt:serverTimestamp()};if(status==="published")data.publishedAt=serverTimestamp();try{if(id)await updateDoc(doc(db,"articles",id),data);else{data.createdAt=serverTimestamp();await addDoc(collection(db,"articles"),data)}await reload();msg("editorMessage",status==="published"?"Articol publicat.":"Draft salvat.");if(!id)fresh();else{const a=articles.find(x=>x.id===id);if(a)edit(a)}}catch(e){console.error(e);msg("editorMessage","Salvarea a fost blocată. Verifică regulile Firestore și contul de administrator.",true)}}
$("loginForm").onsubmit=async e=>{e.preventDefault();msg("loginMessage","Se verifică…");try{await signInWithEmailAndPassword(auth,$("loginEmail").value.trim(),$("loginPassword").value)}catch(e){console.error("Firebase login error:",e);msg("loginMessage","Eroare Firebase: "+(e.code||e.message||"necunoscută"),true)}};
$("aiGenerateButton").onclick=generateArticle;
$("logoutButton").onclick=()=>signOut(auth);$("newArticleButton").onclick=fresh;$("articleForm").onsubmit=e=>{e.preventDefault();save("draft")};$("publishButton").onclick=()=>save("published");
$("unpublishButton").onclick=async()=>{const id=$("articleId").value;if(!id||!confirm("Retragi articolul de pe site?"))return;try{await updateDoc(doc(db,"articles",id),{status:"draft",updatedAt:serverTimestamp()});await reload();edit(articles.find(a=>a.id===id));msg("editorMessage","Articol retras din publicare.")}catch{msg("editorMessage","Retragerea a fost blocată de regulile Firestore.",true)}};
$("deleteButton").onclick=async()=>{const id=$("articleId").value;if(!id||!confirm("Ștergi definitiv articolul?"))return;try{await deleteDoc(doc(db,"articles",id));await reload();fresh();msg("editorMessage","Articol șters.")}catch{msg("editorMessage","Ștergerea a fost blocată de regulile Firestore.",true)}};
document.querySelectorAll(".admin-tab").forEach(b=>b.onclick=()=>{document.querySelectorAll(".admin-tab").forEach(x=>x.classList.toggle("active",x===b));const engine=b.dataset.view==="engine";$("engineView").hidden=!engine;$("articleWorkspace").hidden=engine;if(!engine){filter=b.dataset.filter;render()}});$("engineSaveButton").onclick=()=>saveEngine(false);$("engineStartButton").onclick=()=>saveEngine(true);$("engineStopButton").onclick=()=>saveEngine(false);
onAuthStateChanged(auth,async user=>{ $("loginView").hidden=!!user;$("dashboardView").hidden=!user;if(!user)return;$("signedInAs").textContent="Conectat: "+user.email;lock(true);try{const a=await getDoc(doc(db,"admins",user.uid));if(!a.exists()||a.data().active!==true){await signOut(auth);msg("loginMessage","Cont neautorizat. UID-ul trebuie adăugat în colecția admins.",true);return}await reload();await loadEngineConfig();fresh()}catch(e){console.error(e);await signOut(auth);msg("loginMessage","Nu s-a putut verifica accesul. Verifică regulile Firestore.",true)}});
