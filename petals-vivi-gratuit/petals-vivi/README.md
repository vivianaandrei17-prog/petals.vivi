# Petals.vivi – site v2 (multi-pagină)
site publicat
## Pornire
```bash
npm install
cp .env.example .env      # completează ADMIN_PASSWORD, SITE_URL și (opțional) ANTHROPIC_API_KEY
npm start                 # http://localhost:3000   •   admin: /admin
```
Node.js 18+. Datele (cereri, recenzii, chat, statistici) se salvează în `data/db.json` – fă backup la el.

## Pagini
Acasă `/` · Catalog `/catalog` · Produs `/produs/<id>` · Culori `/culori` · Ghid cadouri `/cadouri` · Despre `/despre` · Recenzii `/recenzii` · Cere ofertă `/oferta` · Contact `/contact` · Favorite `/favorite` · `sitemap.xml` · `robots.txt`

## Unde modifici
- `site.config.json` – nume, adresă site, livrare, rețele sociale, telefon/WhatsApp
- `products.json` – buchetele (texte, poze, ocazii, stil, pentru cine e)
- `colors.json` – catalogul de culori
- Din **admin**: badge-uri, produse recomandate/ascunse, preț, bară de promoție cu numărătoare inversă, popup, telefon/WhatsApp
- `api-core.js` – logica (chatbot, recomandări, statistici); `render.js` – paginile; `public/js/app.js` – interacțiunile

## Previzualizare fără server
`node build-preview.js dist-preview` → site static cu date în browser (parola admin: `admin`).
