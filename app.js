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


function articleDate(value) {
  const ms = timestampValue(value);
  return ms ? new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", year: "numeric" }).format(new Date(ms)) : "";
}

function renderHomepageLead(articles) {
  const root = document.querySelector("#homepageLead");
  if (!root) return;
  if (!articles.length) {
    root.innerHTML = '<div class="lead-loading">Prima pagină va afișa aici articolele după prima publicare.</div>';
    return;
  }
  // Articles are already sorted by publishedAt descending: the newest approved article leads the homepage.
  const featured = articles[0];
  const others = articles.filter(a => a.id !== featured.id).slice(0, 3);
  const image = featured.imageUrl
    ? '<img src="' + esc(featured.imageUrl) + '" alt="' + esc(featured.imageAlt || featured.title || "MEDIA PLUS") + '">'
    : '<div class="lead-image-fallback"><span>MEDIA PLUS / ' + esc(featured.category || "ACTUALITATE").toLocaleUpperCase("ro-RO") + '</span><b>INFORMAȚIA<br>CONTEAZĂ.</b></div>';
  const words = String(featured.body || featured.content || "").trim().split(/\s+/).filter(Boolean).length;
  const reading = Math.max(1, Math.ceil(words / 220));
  root.innerHTML =
    '<article class="lead-story"><a class="lead-image" href="article.html?id=' + encodeURIComponent(featured.id) + '">' + image + '</a>' +
    '<div class="lead-copy"><span class="category">' + esc(featured.category || "ACTUALITATE").toLocaleUpperCase("ro-RO") + '</span>' +
    '<h1><a href="article.html?id=' + encodeURIComponent(featured.id) + '">' + esc(featured.title || "Articol principal") + '</a></h1>' +
    '<p class="standfirst">' + esc(featured.excerpt || "") + '</p>' +
    '<div class="byline">DE <strong>' + esc(featured.author || "REDACȚIA MEDIA PLUS") + '</strong><span>•</span> ' + reading + ' MIN DE CITIT' +
    (articleDate(featured.publishedAt) ? '<span>•</span> ' + esc(articleDate(featured.publishedAt)) : '') + '</div></div></article>' +
    '<aside class="lead-aside"><div class="aside-heading">DE CITIT <span>01—' + String(Math.max(others.length, 1)).padStart(2, "0") + '</span></div>' +
    (others.length ? others.map(a => '<article class="aside-story"><span class="category">' + esc(a.category || "ACTUALITATE").toLocaleUpperCase("ro-RO") + '</span><h2><a href="article.html?id=' + encodeURIComponent(a.id) + '">' + esc(a.title || "") + '</a></h2><p>' + esc(a.excerpt || "") + '</p><span class="byline">' + esc(a.author || "MEDIA PLUS") + ' · ' + esc(a.category || "ACTUALITATE") + '</span></article>').join("") :
    '<div class="lead-loading">Alte articole vor apărea aici după publicare.</div>') + '</aside>';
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
    const [snapshot, groupedSnapshot] = await Promise.all([
      getDocs(articlesQuery),
      getDocs(collection(db, "category_articles"))
    ]);
    const legacy = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    const grouped = [];
    groupedSnapshot.docs.forEach(categoryDoc => {
      const data = categoryDoc.data();
      (Array.isArray(data.articles) ? data.articles : []).forEach(article => {
        if (article.status === "published") grouped.push({ ...article, id: article.id });
      });
    });
    const articles = [...legacy, ...grouped]
      .sort((a, b) => timestampValue(b.publishedAt || b.createdAt) - timestampValue(a.publishedAt || a.createdAt));
    if (!articles.length) {
      container.innerHTML = '<div class="empty-state">Nu există încă articole publicate.</div>';
      return;
    }

    renderHomepageLead(articles);
    const loadMoreButton = document.querySelector("#loadMoreArticles");
    let visibleArticleCount = 20;
    let currentArticleList = [];

    const renderArticles = (items, reset = true) => {
      if (reset) visibleArticleCount = 20;
      currentArticleList = items;
      const visibleItems = currentArticleList.slice(0, visibleArticleCount);
      container.innerHTML = visibleItems.length ? visibleItems.map(article => {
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
      }).join("") : '<div class="empty-state">' + (items.length ? "Nu există articole de afișat." : "Nu există încă articole noi în această secțiune.") + '</div>';
      if (loadMoreButton) {
        loadMoreButton.hidden = currentArticleList.length <= visibleArticleCount;
      }
    };

    loadMoreButton?.addEventListener("click", () => {
      visibleArticleCount += 20;
      renderArticles(currentArticleList, false);
    });
    // The lead story and the three "De citit" stories occupy the first four positions.
    // Do not repeat any of them in the "Ultimele articole" section.
    const alreadyShownAbove = new Set(articles.slice(0, 4).map(article => article.id));
    const latestOnly = articles.filter(article => !alreadyShownAbove.has(article.id));
    renderArticles(latestOnly);
    const searchForm = document.querySelector("#siteSearch");
    searchForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const term = document.querySelector("#searchInput").value.trim().toLocaleLowerCase("ro-RO");
      const filtered = latestOnly.filter(article =>
        [article.title, article.excerpt, article.body, article.content, article.category, article.author]
          .some(value => String(value || "").toLocaleLowerCase("ro-RO").includes(term))
      );
      renderArticles(term ? filtered : latestOnly, true);
      document.querySelector("#ultimele")?.scrollIntoView({ behavior: "smooth" });
    });
  } catch (error) {
    console.error("Eroare la încărcarea articolelor din Firestore:", error);
    container.innerHTML = '<div class="empty-state">Nu am putut încărca articolele. Verificăm configurația și regulile Firestore.</div>';
  }
}

loadArticles();
