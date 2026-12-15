# Déploiement gratuit, pas à pas

Objectif : mettre le site en ligne sans rien payer, avec Neon (base de données), Vercel Hobby (hébergement) et l'adresse gratuite `https://<projet>.vercel.app`.

## 1. Créer la base Neon (gratuit)

1. Crée un compte sur [neon.com](https://neon.com) et un nouveau projet (région Europe, par exemple Francfort).
2. Dans le tableau de bord, clique sur **Connect** et active l'option **Pooled connection**.
3. Copie la chaîne de connexion. Elle ressemble à `postgresql://utilisateur:motdepasse@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`. Garde-la secrète.

## 2. Remplir la base une première fois (en local)

Crée un fichier `.env.local` à la racine du projet (il est ignoré par git) avec la ligne :

```
DATABASE_URL=postgresql://...ta chaîne copiée...
```

Puis, dans PowerShell, à la racine du projet :

```powershell
npm install
```

```powershell
npm run ingest
```

Si PowerShell répond que l'exécution de scripts est désactivée, tape `npm.cmd` à la place de `npm` (par exemple `npm.cmd run ingest`).

Passer par `.env.local` évite que le mot de passe de la base reste dans l'historique de PowerShell.

L'ingestion récupère les offres et crée les tables. Elle prend quelques minutes. Ensuite, le cron de Vercel la relance chaque jour.

## 3. Mettre le code sur GitHub

1. Crée un dépôt vide sur [github.com](https://github.com/new).
2. Envoie le projet dedans (le fichier `.env.local` est ignoré par git, ne le force jamais).

## 4. Importer le projet dans Vercel (Hobby)

1. Crée un compte sur [vercel.com](https://vercel.com) avec le plan **Hobby**, puis **Add New... > Project** et choisis ton dépôt GitHub.
2. Avant de déployer, ajoute les variables d'environnement :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | la chaîne Neon (pooled) |
| `CRON_SECRET` | une longue valeur aléatoire (voir ci-dessous) |
| `INGEST_USER_AGENT` | par exemple `RemoteJobsAggregator/0.1 (+mailto:ton-adresse@exemple.fr)` |
| `PUBLISHER_NAME` | ton nom ou un pseudo (mentions légales, obligatoire en France) |
| `CONTACT_EMAIL` | une adresse de contact dédiée au site (mentions légales) |
| `NEXT_PUBLIC_SITE_URL` | optionnel : sans elle, le site utilise l'adresse `.vercel.app` du projet |

Pour générer `CRON_SECRET` :

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

3. Clique sur **Deploy**.

## 5. Vérifier

- Le site est en ligne sur `https://<projet>.vercel.app` (le nom du projet que tu as choisi).
- Dans Vercel, onglet **Settings > Cron Jobs** : la tâche `/api/cron/ingest` doit apparaître (une fois par jour, 06:00 UTC). Tu peux la lancer à la main avec **Run**.
- Ouvre `/sitemap.xml` et `/robots.txt` pour vérifier qu'ils répondent.
- Ouvre `/mentions-legales` : ton pseudo et ton adresse de contact doivent s'afficher. Ils viennent des variables `PUBLISHER_NAME` et `CONTACT_EMAIL`, donc ils ne sont jamais écrits dans le dépôt public.

## Limites du plan Hobby

- Usage non commercial uniquement. Si le site rapporte de l'argent (pub, abonnement), il faut passer au plan Pro.
- Un seul cron par jour, ce qui suffit ici.
- Le plan gratuit de Neon est limité en stockage : si la base grossit trop, baisse `HIMALAYAS_MAX_PAGES` ou `JOB_TTL_DAYS`.

## Plus tard : un nom de domaine (optionnel)

1. Achète un domaine chez le registrar de ton choix.
2. Dans Vercel, **Settings > Domains**, ajoute-le et suis les indications DNS.
3. Mets `NEXT_PUBLIC_SITE_URL` à `https://ton-domaine.fr` et redéploie.
