import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCEKB5jui_MXVjIkWn-8Lr2dNMV0ko-wLg",
  authDomain: "media-plus-ad6aa.firebaseapp.com",
  projectId: "media-plus-ad6aa",
  messagingSenderId: "79154415582",
  appId: "1:79154415582:web:bde76515216f8f57c37f4f",
  measurementId: "G-ZEMWPX3TPC"
};

document.querySelector("#year").textContent = new Date().getFullYear();
const dateEl = document.querySelector("#currentDate");
if (dateEl) dateEl.textContent = new Intl.DateTimeFormat("ro-RO", { weekday:"long", day:"numeric", month:"long", year:"numeric" }).format(new Date()).toLocaleUpperCase("ro-RO");

const menuToggle = document.querySelector("#menuToggle");
const mainNav = document.querySelector("#mainNav");
menuToggle?.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}
function formatDate(value) {
  if (value && typeof value.toDate === "function") value = value.toDate();
  else if (typeof value === "string") value = new Date(value);
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return "";
  return new Intl.DateTimeFormat("ro-RO", {day:"numeric",month:"long",year:"numeric"}).format(value);
}
async function loadArticle() {
  const target = document.querySelector("#articleContent");
  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    target.innerHTML = '<div class="article-error">Nu a fost specificat niciun articol. <a href="index.html#ultimele">Înapoi la homepage</a>.</div>';
    return;
  }
  try {
    const db = getFirestore(initializeApp(firebaseConfig));
    const snap = await getDoc(doc(db, "articles", id));
    if (!snap.exists() || snap.data().status !== "published") {
      target.innerHTML = '<div class="article-error">Articolul nu există sau nu este publicat. <a href="index.html#ultimele">Înapoi la homepage</a>.</div>';
      return;
    }
    const a = snap.data();
    document.title = (a.title || "Articol") + " — MEDIA PLUS";
    const paragraphs = String(a.body || a.content || a.excerpt || "")
      .split(/\n\s*\n/)
      .map(p => p.trim())
      .filter(Boolean)
      .map(p => '<p>' + esc(p).replace(/\n/g,"<br>") + '</p>')
      .join("");
    target.innerHTML =
      '<article class="full-article">' +
      '<div class="article-topline"><span class="category">' + esc(a.category || "ACTUALITATE") + '</span><span class="article-date">' + esc(formatDate(a.publishedAt)) + '</span></div>' +
      '<h1>' + esc(a.title || "Fără titlu") + '</h1>' +
      (a.excerpt ? '<p class="article-standfirst">' + esc(a.excerpt) + '</p>' : '') +
      '<div class="article-byline">DE <strong>' + esc(a.author || "REDACȚIA MEDIA PLUS") + '</strong></div>' +
      (a.imageUrl ? '<figure class="article-hero-image"><img src="' + esc(a.imageUrl) + '" alt="' + esc(a.imageAlt || a.title || "") + '"></figure>' : '') +
      '<div class="article-prose">' + (paragraphs || '<p>Textul integral al articolului va fi adăugat de redacție.</p>') + '</div>' +
      '<div class="article-endmark">■</div>' +
      '</article>';
  } catch (error) {
    console.error("Eroare la încărcarea articolului:", error);
    target.innerHTML = '<div class="article-error">Nu am putut încărca articolul. Verifică conexiunea și regulile Firestore.</div>';
  }
}
loadArticle();
