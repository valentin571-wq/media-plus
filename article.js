import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, doc, getDoc, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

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
async function loadRelatedArticles(db, currentId) {
  const section = document.querySelector("#relatedArticles");
  if (!section) return;
  try {
    const [snapshot, groupedSnapshot] = await Promise.all([
      getDocs(query(collection(db, "articles"), where("status", "==", "published"))),
      getDocs(collection(db, "category_articles"))
    ]);
    const all = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    groupedSnapshot.docs.forEach(categoryDoc => (categoryDoc.data().articles || []).forEach(item => {
      if (item.status === "published") all.push({ ...item, id: item.id });
    }));
    const recent = all.filter(item => item.id !== currentId)
      .sort((x, y) => {
        const tx = x.publishedAt && typeof x.publishedAt.toMillis === "function" ? x.publishedAt.toMillis() : Date.parse(x.publishedAt || "") || 0;
        const ty = y.publishedAt && typeof y.publishedAt.toMillis === "function" ? y.publishedAt.toMillis() : Date.parse(y.publishedAt || "") || 0;
        return ty - tx;
      }).slice(0, 15);
    for (let i = recent.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [recent[i], recent[j]] = [recent[j], recent[i]];
    }
    const picks = recent.slice(0, 3);
    if (!picks.length) { section.hidden = true; return; }
    section.innerHTML = '<div class="related-heading"><span class="section-kicker">CONTINUĂ SĂ CITEȘTI</span><h2>Mai multe articole</h2></div>' +
      '<div class="related-grid">' + picks.map(item => {
        const image = item.imageUrl ? '<img src="' + esc(item.imageUrl) + '" alt="' + esc(item.imageAlt || item.title || "MEDIA PLUS") + '" loading="lazy">' : '<span class="related-image-fallback">MEDIA PLUS</span>';
        return '<article class="related-card"><a href="article.html?id=' + encodeURIComponent(item.id) + '">' +
          '<div class="related-thumb">' + image + '</div><div class="related-copy"><span class="category">' + esc(item.category || "ACTUALITATE") + '</span>' +
          '<h3>' + esc(item.title || "") + '</h3><p>' + esc(item.excerpt || "") + '</p></div></a></article>';
      }).join("") + '</div>';
    section.hidden = false;
  } catch (error) { console.error("Eroare la încărcarea articolelor recomandate:", error); section.hidden = true; }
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
    let a = null;
    if (id.startsWith("g__")) {
      const parts = id.split("__");
      const groupedSnap = await getDoc(doc(db, "category_articles", parts[1]));
      if (groupedSnap.exists()) a = (groupedSnap.data().articles || []).find(item => item.id === id && item.status === "published") || null;
    } else {
      const snap = await getDoc(doc(db, "articles", id));
      if (snap.exists() && snap.data().status === "published") a = snap.data();
    }
    if (!a) {
      target.innerHTML = '<div class="article-error">Articolul nu există sau nu este publicat. <a href="index.html#ultimele">Înapoi la homepage</a>.</div>';
      return;
    }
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
    await loadRelatedArticles(db, id);
  } catch (error) {
    console.error("Eroare la încărcarea articolului:", error);
    target.innerHTML = '<div class="article-error">Nu am putut încărca articolul. Verifică conexiunea și regulile Firestore.</div>';
  }
}
loadArticle();
