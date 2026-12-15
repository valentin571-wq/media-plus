# MEDIA PLUS

Publicație digitală: actualitate, business, tehnologie, HoReCa și oameni.

## Fișiere
- `index.html` — homepage public
- `admin.html` — interfață inițială pentru redacție (demonstrativă)
- `styles.css` — stiluri responsive
- `app.js` — încărcarea articolelor publicate din Cloud Firestore

## Configurare Firebase
1. Creează o aplicație Web în proiectul `media-plus-ad6aa`.
2. Copiază configurația SDK în `app.js` și completează valorile `YOUR_...`.
3. Creează colecția `articles` cu câmpurile `title`, `category`, `excerpt`, `imageUrl`, `status` și `publishedAt`.
4. Configurează reguli Firestore restrictive înainte de a introduce date reale.

Firebase Storage nu este folosit. ImgBB va fi integrat printr-un backend securizat; cheia API nu trebuie introdusă în JavaScript public.

## Stadiu
Homepage-ul este un prototip frontend. Panoul ADMIN nu salvează articole și nu este securizat/pregătit pentru producție. Urmează Firebase Authentication, reguli Firestore, endpoint ImgBB securizat și fluxul de aprobare/publicare.