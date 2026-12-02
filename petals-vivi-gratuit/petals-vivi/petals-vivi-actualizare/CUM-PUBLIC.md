# Publicare gratuită (Netlify + Supabase)

1. Supabase: proiect nou → SQL Editor → lipești supabase/schema.sql (schimbă emailul de sus) → Run
2. Supabase: Authentication → Users → Add user (emailul de mai sus + o parolă) → bifezi „Auto confirm”
3. Supabase: Authentication → Sign In / Providers → oprești „Allow new users to sign up”
4. Supabase: Project Settings → API Keys → copiezi cheia „Publishable key” (adresa e pe pagina principală a proiectului)
5. GitHub: urci fișierele acestui folder
6. Netlify: Add new site → Import from GitHub → alegi repo-ul (setările de build se iau singure)
7. Netlify: Site configuration → Environment variables:
   SUPABASE_URL = Project URL
   SUPABASE_ANON_KEY = cheia „Publishable key” (sb_publishable_...)
   SITE_URL = adresa site-ului (ex: https://petals-vivi.netlify.app)
   apoi Deploys → Trigger deploy
8. Admin: adresa-site/admin → emailul și parola de la pasul 2
