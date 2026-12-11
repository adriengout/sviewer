# Migrer vers « Carte sViewer » (`sviewer_map`)

Procédure pour les administrateurs Superset / geOrchestra. Deux étapes **indépendantes**, à faire dans cet ordre :

| Étape | Où | Quoi | Graphiques modifiés |
|---|---|---|---|
| **A** | Superset 5 (plugin dynamique) | graphiques evo (`sviewer_map_evo`) et 0.1 → `sviewer_map` | oui, par l'outil de migration |
| **B** | Superset 5 → 6 | le plugin passe de dynamique à intégré à l'image | non |

Faire B avant A reste possible, mais les graphiques evo affichent une erreur jusqu'à leur conversion : le plugin evo n'existe pas dans l'image Superset 6.

---

## Étape A — convertir les graphiques evo et 0.1 (Superset 5)

### Ce que fait l'outil

- Lit les graphiques par l'API REST de Superset, sans accès à la base.
- Pour chaque graphique `sviewer_map_evo` ou `sviewer_map` : applique les règles de conversion (types, noms de réglages, format des couleurs, étiquettes…) et affiche chaque réglage modifié.
- Ne touche à rien sans `--apply`. Avec `--apply` : enregistre d'abord l'export Superset (ZIP) des graphiques concernés, puis les met à jour un par un, arrêt à la première erreur.
- Les identifiants des graphiques ne changent pas : tableaux de bord, filtres natifs et liens vers les graphiques restent valides.
- Un graphique converti porte le réglage `sviewer_migrated_from` ; relancer l'outil ne le modifie plus.

### Prérequis

- [ ] Superset 5 avec **les deux plugins chargés** (evo et Carte sViewer, clé `sviewer_map`), pour comparer avant / après.
- [ ] Version de Carte sViewer déployée = celle de l'outil (même commit) : mêmes règles, même rendu.
- [ ] sViewer à jour côté serveur cartographique (extension `superset` avec la capacité `clear-on-empty` : une carte sans résultat se vide).
- [ ] Compte **administrateur** Superset, ou propriétaire de tous les graphiques à convertir.
- [ ] Node.js ≥ 18 sur le poste qui lance l'outil, accès HTTPS à Superset, dépôt du plugin avec `npm ci` fait.

### 1. Identifiants

L'outil lit les identifiants dans l'environnement (rien dans l'historique du shell).

**Derrière le proxy de sécurité geOrchestra** (cas habituel) : cookie de session.

1. Se connecter à Superset dans le navigateur avec le compte administrateur.
2. Outils de développement → onglet Réseau → n'importe quelle requête `/superset/…` → en-tête de requête `Cookie` → copier la valeur entière.
3. Dans le terminal :

```bash
export SUPERSET_COOKIE='JSESSIONID=…; session=…'
```

**Connexion directe à Superset** (base d'utilisateurs Superset, sans proxy) : jeton.

```bash
export SUPERSET_TOKEN='eyJ…'   # POST /api/v1/security/login, champ access_token
```

Le cookie expire avec la session : en cas de 401, se reconnecter et recopier.

### 2. Simulation

```bash
npm run migrate -- --url https://mon-serveur/superset
```

Sortie, par graphique :

```
#101 "Sites CLEA" (sviewer_map_evo) owners: Jeanne Martin
  rules: viz-type, ramp-palette, cat-colors, legend-title
  viz_type: "sviewer_map_evo" -> "sviewer_map"
  cat_colors: "forêt:#4e79a7" -> (absent)
  …
4 chart(s), 3 to migrate, 0 skipped.
```

- `unchanged` : déjà converti ou rien à faire.
- `SKIP: params unreadable` : réglages illisibles, à reconfigurer à la main (voir « Repli »).

Relire la liste : bons graphiques, bon nombre, aucun SKIP inattendu.

### 3. Essai sur des copies

1. Dans Superset, dupliquer 1 ou 2 graphiques evo (Enregistrer sous…). Noter leurs identifiants (dans l'URL : `slice_id=…`).
2. Convertir ces copies seulement :

```bash
npm run migrate -- --url https://mon-serveur/superset --apply --only 201,202
```

3. Vérifier les copies (liste ci-dessous) à côté des originaux evo.

### 4. Conversion réelle

Par lots (`--only`) ou en une fois :

```bash
npm run migrate -- --url https://mon-serveur/superset --apply --all
```

Le fichier de sauvegarde est `sviewer-charts-backup-<date>.zip` dans le dossier courant, ou celui donné par `--backup fichier.zip` (jamais écrasé : choisir un nom neuf). **Le conserver** jusqu'à la fin des vérifications.

### 5. Vérifier chaque graphique

Ouvrir le graphique, puis le tableau de bord qui le contient :

- [ ] La carte s'affiche, emprise et zoom attendus.
- [ ] Couleurs : catégories et dégradé identiques à evo.
- [ ] Légende : titre, groupes, catégories masquées à l'ouverture, ordre.
- [ ] Info-bulle : colonnes affichées, étiquettes.
- [ ] Filtres du tableau de bord et filtrage croisé (clic sur la carte) : effet attendu.
- [ ] **Enregistrer** le graphique une fois (sans rien changer) : Superset reconstruit son contexte de requête, utilisé par les rapports, alertes et le cache.

### 6. Retirer evo

Quand tous les graphiques sont vérifiés : relancer la simulation (`0 to migrate`), puis Paramètres → Plugins → supprimer l'entrée `sviewer_map_evo`, et cesser de servir son bundle.

### Revenir en arrière

Graphiques → Importer → fichier de sauvegarde ZIP, cocher « écraser ». Les graphiques reprennent leurs réglages d'avant (et le type evo : garder le plugin evo chargé tant qu'un retour est possible).

### Dépannage

| Message | Cause | Action |
|---|---|---|
| `No credentials.` | ni `SUPERSET_COOKIE` ni `SUPERSET_TOKEN` | exporter l'un des deux dans le même terminal |
| `HTTP 401` | session expirée, cookie incomplet | se reconnecter, recopier tout l'en-tête `Cookie` |
| `HTTP 403` sur `PUT` | compte non propriétaire du graphique | administrateur, ou s'ajouter aux propriétaires |
| `no CSRF token` / `HTTP 400 … CSRF` | le proxy ne transmet pas le jeton CSRF | vérifier l'URL (`…/superset`, sans `/` final), réessayer avec un cookie frais |
| `Not sViewer charts (or not visible to you)` | identifiant erroné, ou graphique hors des droits du compte | contrôler l'identifiant dans l'URL du graphique |
| `#… FAILED` puis `Stopped.` | erreur Superset sur ce graphique | les graphiques déjà faits restent convertis ; corriger, relancer (les convertis sont ignorés) ou restaurer le ZIP |

### Repli : reconfigurer à la main

Pour un graphique que l'outil saute ou convertit mal : restaurer sa version evo (ZIP), créer un nouveau graphique Carte sViewer sur le même jeu de données en recopiant les réglages, le placer dans le tableau de bord à la place de l'ancien.

### Hors périmètre

- Liens « explore » partagés (permaliens d'exploration) d'un graphique evo : stockés à part, non convertis. Les liens vers le graphique enregistré (`slice_id`) fonctionnent.
- Graphiques non enregistrés, brouillons d'exploration.

---

## Étape B — passer de Superset 5 à Superset 6

Le plugin devient **intégré** à l'image Superset 6 (geOrchestra : `georchestra/superset:6.1.0-georchestra-02` ou suivante, avec Carte sViewer dans `MainPreset`, clé `sviewer_map`). Même clé, même version que le plugin dynamique : les graphiques s'ouvrent sans modification.

L'outil `npm run upgrade-check` relève les graphiques sViewer **avant** la bascule et les contrôle **après**. La bascule elle-même (sauvegarde de la base, nouvelle image, mise à jour de la base) dépend de l'hébergement : elle reste à l'exploitant. Identifiants : comme pour l'étape A (`SUPERSET_COOKIE` ou `SUPERSET_TOKEN`).

### 1. Avant — sur Superset 5

```bash
npm run upgrade-check -- snapshot --url https://mon-serveur/superset
```

- Écrit `sviewer-upgrade-snapshot-<date>.json` (réglages de chaque graphique sViewer, entrées de plugins dynamiques) et `…zip` (export Superset des graphiques). **Garder les deux.**
- `WARN … evo chart(s) left` : étape A pas faite. Faire l'étape A d'abord, ou accepter que ces graphiques affichent une erreur sous Superset 6.

### 2. Bascule — exploitant

1. **Sauvegarde** de la base de métadonnées Superset (ex. `pg_dump`).
2. **Nouvelle image** Superset 6.x avec le plugin intégré.
3. **Mise à jour de la base** : `superset db upgrade`, puis `superset init`.
4. **Supprimer l'entrée dynamique** `sviewer_map` (Paramètres → Plugins), puis retirer `DYNAMIC_PLUGINS` de `FEATURE_FLAGS` s'il ne sert plus. Sinon le plugin est déclaré deux fois et le dernier chargé l'emporte.
5. **CSP** : la directive `frame-src` de `TALISMAN_CONFIG` doit lister l'origine du ou des sViewer. Les valeurs par défaut de la 6 peuvent l'écraser.

### 3. Après — sur Superset 6

```bash
npm run upgrade-check -- verify --url https://mon-serveur/superset \
  --snapshot sviewer-upgrade-snapshot-<date>.json
```

| Ligne | Contrôle | Si `FAIL` |
|---|---|---|
| `U2` | chaque graphique relevé existe encore, même type, mêmes réglages | réglages réécrits par la mise à jour de la base : comparer les clés listées ; réimporter le ZIP si besoin |
| `evo chart(s) left` | aucun graphique evo restant | lancer l'étape A (`npm run migrate`) |
| `U3` | plus d'entrée de plugin dynamique `sviewer_map` / `sviewer_map_evo` | la supprimer (Paramètres → Plugins) |
| `U5` | `frame-src` autorise chaque origine sViewer des graphiques | ajouter l'origine à `frame-src` ; `--sviewer https://…` ajoute une origine à contrôler (ex. sViewer trouvé automatiquement) |

`WARN` sans `FAIL` : à vérifier à la main (liste des plugins illisible, pas d'en-tête CSP). Code de sortie 0 = tout est bon.

### 4. Contrôle visuel et fin

1. Ouvrir un graphique Carte sViewer par tableau de bord : carte, couleurs, légende, info-bulle, filtrage croisé.
2. Cesser de servir le bundle dynamique (`…/ext/superset/dist/superset-plugin-chart-sviewer.js`).

Retour arrière : restaurer la base de métadonnées sauvegardée et l'image Superset 5.
