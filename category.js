import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const firebaseConfig = {
  apiKey: "AIzaSyCEKB5jui_MXVjIkWn-8Lr2dNMV0ko-wLg",
  authDomain: "media-plus-ad6aa.firebaseapp.com",
  projectId: "media-plus-ad6aa",
  messagingSenderId: "79154415582",
  appId: "1:79154415582:web:bde76515216f8f57c37f4f",
  measurementId: "G-ZEMWPX3TPC"
};
document.querySelector("#year").textContent=new Date().getFullYear();
const dateEl=document.querySelector("#currentDate");if(dateEl)dateEl.textContent=new Intl.DateTimeFormat("ro-RO",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date()).toLocaleUpperCase("ro-RO");
const toggle=document.querySelector("#menuToggle"),nav=document.querySelector("#mainNav");toggle?.addEventListener("click",()=>{const open=nav.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));});
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function dateNum(v){if(v&&typeof v.toMillis==="function")return v.toMillis();if(v instanceof Date)return v.getTime();if(typeof v==="string")return Date.parse(v)||0;return 0;}
function card(a){const image=a.imageUrl?'<img src="'+esc(a.imageUrl)+'" alt="'+esc(a.title||"MEDIA PLUS")+'" loading="lazy">':"MEDIA PLUS";return '<article class="article-card"><a class="article-card-link" href="article.html?id='+encodeURIComponent(a.id)+'"><div class="article-thumb">'+image+'</div><div class="article-body"><span class="category">'+esc(a.category||"ACTUALITATE")+'</span><h3>'+esc(a.title||"")+'</h3><p>'+esc(a.excerpt||"")+'</p><span class="meta">MEDIA PLUS · CITEȘTE ARTICOLUL ↗</span></div></a></article>';}
async function loadCategory(){
 const params=new URLSearchParams(location.search),requested=params.get("category")||"Actualitate";
 const allowed=["Actualitate","Business","Tehnologie","HoReCa","Oameni","Sport"];
 const category=allowed.find(x=>x.toLocaleLowerCase("ro-RO")===requested.toLocaleLowerCase("ro-RO"))||"Actualitate";
 document.title=category+" — MEDIA PLUS";document.querySelector("#categoryTitle").textContent=category;document.querySelector("#categoryDescription").textContent="Articole, știri și perspective din categoria "+category+".";
 try{
  const db=getFirestore(initializeApp(firebaseConfig));
  const [legacySnap,groupSnap]=await Promise.all([getDocs(query(collection(db,"articles"),where("status","==","published"))),getDocs(collection(db,"category_articles"))]);
  const legacy=legacySnap.docs.map(d=>({id:d.id,...d.data()})).filter(a=>String(a.category||"").toLocaleLowerCase("ro-RO")===category.toLocaleLowerCase("ro-RO"));
  const grouped=[];groupSnap.docs.forEach(d=>(d.data().articles||[]).forEach(a=>{if(a.status==="published"&&String(a.category||d.data().category||"").toLocaleLowerCase("ro-RO")===category.toLocaleLowerCase("ro-RO"))grouped.push({...a,id:a.id});}));
  const articles=[...legacy,...grouped].sort((a,b)=>dateNum(b.publishedAt||b.createdAt)-dateNum(a.publishedAt||a.createdAt));
  document.querySelector("#categoryCount").textContent=articles.length+" articole";
  document.querySelector("#categoryArticles").innerHTML=articles.length?articles.map(card).join(""):'<div class="empty-state">Nu există încă articole publicate în această categorie.</div>';
 }catch(e){console.error(e);document.querySelector("#categoryArticles").innerHTML='<div class="empty-state">Nu am putut încărca articolele. Verifică regulile Firestore.</div>';}
}
loadCategory();