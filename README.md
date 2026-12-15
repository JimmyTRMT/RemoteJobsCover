# Remote Jobs Worldwide

Agrégateur d'offres en télétravail complet, toutes régions confondues. On filtre par métier, région acceptée, salaire, niveau, date ou source, ou on tape sa recherche en une phrase. Le profil de candidature reste dans le navigateur, et une extension Chrome s'en sert pour pré-remplir les formulaires.

## Sources

Uniquement des API ou flux publics, en suivant leurs conditions :

- [Himalayas](https://himalayas.app) : ~120 000 offres avec salaires, pagination par curseur.
- [Remote OK](https://remoteok.com) : les ~100 dernières. Lien retour *dofollow* et mention obligatoires.
- [Remotive](https://remotive.com) : offres publiques avec 24 h de délai. Lien retour et mention, 4 appels par jour max.
- [Jobicy](https://jobicy.com) : les ~100 dernières. Mention et bouton vers l'URL d'origine.
- [Arbeitnow](https://www.arbeitnow.com) : Allemagne / Europe, on ne garde que le remote. Lien retour apprécié ; pour un usage commercial il faut les contacter.
- [We Work Remotely](https://weworkremotely.com) : flux RSS.

LinkedIn et Indeed interdisent le scraping, donc ils n'y sont pas. Si le site devient commercial, il faudra relire les conditions de chaque source : Remotive et Arbeitnow demandent alors un accord payant.

## Gratuit ou payant

Par défaut tout tourne gratuitement. Chaque brique se bascule avec une variable d'environnement (`.env.local` en local, réglages Vercel en prod), sans toucher au code. Le récap est en tête de `src/lib/config.ts`.

- Base de données : PGlite embarqué en dev, puis l'offre gratuite de Neon ou Supabase. Pour passer en payant on garde la même `DATABASE_URL`.
- Limiteur de requêtes : `RATE_LIMIT_STORE=memory`, ou `upstash` (Upstash Redis) dès qu'il y a plusieurs instances.
- Hébergement : Vercel Hobby (usage non commercial), sinon Vercel Pro.
- Volume : `HIMALAYAS_MAX_PAGES=50` donne ~1 000 offres Himalayas, on monte la valeur pour en avoir plus.

## En local

```powershell
npm install
copy .env.example .env.local   # puis renseigner DATABASE_URL si besoin
npm run ingest                 # récupère les offres dans la base locale (.data/)
npm run dev                    # http://localhost:3000
```

Avec la base locale, ne lance pas `npm run ingest` pendant que `npm run dev` tourne.

## Déploiement (Vercel + Neon)

Le pas à pas gratuit, pour débutant, est dans [DEPLOY.md](DEPLOY.md). En résumé :

1. Créer une base PostgreSQL gratuite (Neon ou Supabase) et récupérer son URL.
2. Importer le dépôt dans Vercel et ajouter `DATABASE_URL` et `CRON_SECRET`.
3. Renseigner `NEXT_PUBLIC_SITE_URL` (URL publique, sert au sitemap, au canonical et à robots.txt).

`vercel.json` déclenche l'ingestion tous les jours à 06:00 UTC via `/api/cron/ingest`. Le plan Hobby se limite à un cron par jour ; en Pro on peut passer à `0 */6 * * *`. La route déclare `maxDuration = 300`, ce qui demande d'activer le *fluid compute* côté Vercel.

## Commandes

```
npm run dev                    serveur de dev
npm run ingest [-- source…]    ingestion manuelle
npm test                       tests (Vitest)
npm run lint / typecheck       lint et types
npm run build                  build de prod
```

## Organisation du code

- `src/lib/jobs/sources/` : un adaptateur par source, sortie normalisée en `NormalizedJob` (validée par Zod).
- `src/lib/jobs/classify.ts` : régions, métier, niveau et salaire à partir du texte des offres.
- `src/lib/jobs/search.ts` : recherche PostgreSQL, plein texte et filtres.
- `src/lib/jobs/query.ts` : transforme une phrase (« data analyst aux USA, plus de 60k ») en filtres, par règles de mots-clés, sans service externe.
- `src/proxy.ts` pour la CSP avec nonce, `next.config.ts` pour les autres en-têtes de sécurité.
- `extension/` : l'extension Chrome (elle a son propre README).

Les pages `mentions-legales` et `confidentialite` sont à compléter avant la mise en ligne (voir DEPLOY.md).

Pour la sécurité, voir [SECURITY.md](SECURITY.md).
