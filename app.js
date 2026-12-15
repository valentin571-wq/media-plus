import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// Firebase Web App configuration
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
if (dateEl) dateEl.textContent = new Intl.DateTimeFormat("ro-RO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).toLocaleUpperCase("ro-RO");

const toggle = document.querySelector("#menuToggle");
const nav = document.querySelector("#mainNav");
toggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function timestampValue(value) {
  if (value && typeof value.toMillis === "function") return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") return Date.parse(value) || 0;
  return 0;
}

async function loadArticles() {
  const container = document.querySelector("#latestArticles");
  if (!container) return;

  try {
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    // Keep the status filter so Firestore security rules can authorize this public query.
    // Sort in the browser to avoid requiring a composite Firestore index.
    const articlesQuery = query(
      collection(db, "articles"),
      where("status", "==", "published")
    );
    const snapshot = await getDocs(articlesQuery);

    if (snapshot.empty) {
      container.innerHTML = '<div class="empty-state">Nu există încă articole publicate.</div>';
      return;
    }

    const articles = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => timestampValue(b.publishedAt) - timestampValue(a.publishedAt));

    const renderArticles = (items) => {
      container.innerHTML = items.length ? items.map(article => {
      const image = article.imageUrl
        ? '<img src="' + esc(article.imageUrl) + '" alt="' + esc(article.title || "MEDIA PLUS") + '" loading="lazy">'
        : "MEDIA PLUS";

      return '<article class="article-card"><a class="article-card-link" href="article.html?id=' + encodeURIComponent(article.id) + '">' +
        '<div class="article-thumb">' + image + '</div>' +
        '<div class="article-body">' +
        '<span class="category">' + esc(article.category || "ACTUALITATE") + '</span>' +
        '<h3>' + esc(article.title || "") + '</h3>' +
        '<p>' + esc(article.excerpt || "") + '</p>' +
        '<span class="meta">MEDIA PLUS · CITEȘTE ARTICOLUL ↗</span>' +
        '</div></a></article>';
      }).join("") : '<div class="empty-state">Nu am găsit articole pentru această căutare.</div>';
    };
    renderArticles(articles);
    const searchForm = document.querySelector("#siteSearch");
    searchForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const term = document.querySelector("#searchInput").value.trim().toLocaleLowerCase("ro-RO");
      const filtered = articles.filter(article =>
        [article.title, article.excerpt, article.body, article.content, article.category, article.author]
          .some(value => String(value || "").toLocaleLowerCase("ro-RO").includes(term))
      );
      renderArticles(term ? filtered : articles);
      document.querySelector("#ultimele")?.scrollIntoView({ behavior: "smooth" });
    });
  } catch (error) {
    console.error("Eroare la încărcarea articolelor din Firestore:", error);
    container.innerHTML = '<div class="empty-state">Nu am putut încărca articolele. Verificăm configurația și regulile Firestore.</div>';
  }
}

loadArticles();
