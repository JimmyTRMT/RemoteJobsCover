# Sécurité

## Signaler une faille

Pas d'issue publique s'il te plaît : passe par l'onglet Security > Report a vulnerability du dépôt GitHub.

## Ce qui est en place

| Risque | Protection |
|---|---|
| XSS via les descriptions d'offres (contenu tiers) | Nettoyage à l'ingestion par liste blanche (`sanitize-html`) : pas de script, style, iframe, image ni attribut d'événement. Les liens reçoivent `rel="noopener noreferrer nofollow ugc"`. Couvert par des tests unitaires. |
| XSS en général | CSP avec nonce par requête (`script-src 'nonce-…' 'strict-dynamic'`), `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`. |
| Liens `javascript:` ou `data:` | On ne garde que les URL `http(s)` absolues (`safeUrl`), revalidées par Zod. |
| Injection SQL | Requêtes paramétrées (Drizzle), `websearch_to_tsquery` pour le plein texte, `%` et `_` échappés dans `ILIKE`. |
| Abus de la recherche en une phrase | Appels acceptés seulement depuis le site (en-tête `Origin`), 30 requêtes par minute et par IP, message limité à 500 caractères. Aucun service externe n'est appelé. |
| Paramètres d'URL hostiles | Tous les filtres passent par un schéma Zod (valeurs autorisées, bornes). |
| Endpoint d'ingestion | Désactivé tant que `CRON_SECRET` fait moins de 32 caractères ; comparaison en temps constant. |
| Données personnelles (CV) | Jamais envoyées au serveur : `localStorage` côté site, `chrome.storage.local` côté extension. |
| Extension | Injectée seulement au clic. Elle ne soumet jamais de formulaire et ignore les mots de passe, cartes, IBAN et champs invisibles (pièges à données). Hors ATS connus, elle demande confirmation avant d'envoyer le profil. |
| Clickjacking, sniffing, fuite de Referer | `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, `poweredByHeader: false`. |
| Fuite d'erreurs | Messages génériques côté client, le détail ne va que dans les logs serveur. |
| Secrets dans le code | `.env*` ignoré par git, scan gitleaks en CI. |
| Dépendances vulnérables | Dependabot, `npm audit` en CI, CodeQL (`security-extended`) chaque semaine. |

## Limites connues

- Le limiteur est en mémoire par défaut. Sur Vercel, avec plusieurs instances, il faut passer `RATE_LIMIT_STORE=upstash` (déjà prêt).
- `style-src 'unsafe-inline'` reste autorisé à cause des styles inline de React/Next. Les scripts, eux, passent par le nonce.
- L'IP client est lue dans `x-real-ip` / `x-forwarded-for`. Ça ne vaut que derrière un hébergeur qui réécrit ces en-têtes (Vercel, Cloudflare).
