# sViewer — Plugin Apache Superset

Plugin de type graphique natif pour Apache Superset. Affiche des données géographiques issues d'un dataset Superset dans une carte sViewer interactive, embarquée dans le tableau de bord.

Deux modes de déploiement :

- **Superset 4.x / 5.x** : plugin dynamique. Pas de fork, pas de redémarrage serveur, l'administrateur colle une URL.
- **Superset 6.1+** : graphique intégré à l'image, compilé depuis les sources par Superset. Reconstruction et redéploiement de l'image nécessaires ([INTEGRATION.md](INTEGRATION.md)).

---

## Fonctionnement

```
Dataset Superset (lignes avec colonne géométrie)
  → requête serveur (filtres natifs Superset intégrés automatiquement)
    → FeatureCollection GeoJSON
      → postMessage → iframe sViewer
        → carte mise à jour
```

Les filtres du tableau de bord (filtres natifs, filtres temporels) se propagent côté serveur : sViewer ne reçoit que les entités filtrées.

---

## Ce que le graphique fait, et ne fait pas

| Il fait | Il ne fait pas |
|---|---|
| Affiche les lignes d'un dataset Superset (points, lignes, polygones) sur une carte sViewer : fonds de carte, couches WMS, zoom | Ne lit pas de géométrie WKT (utiliser `ST_AsGeoJSON` ou deux colonnes lat/lon) |
| Suit les filtres du tableau de bord : seules les lignes filtrées arrivent sur la carte | Ne dessine pas plus que la *Limite de lignes* (2 000 par défaut ; un bandeau prévient) |
| Colore par catégorie ou par dégradé, taille proportionnelle, légende cliquable | Taille proportionnelle : points seulement |
| Fiche au clic, filtrage croisé vers les autres graphiques | Pas de modification des données depuis la carte |

---

## Premier graphique en 5 minutes

Il faut le graphique installé (voir *Installation*, par l'administrateur) et un sViewer joignable. Cet exemple n'a besoin d'aucune table : un dataset virtuel suffit, sur n'importe quelle base.

**1. Créer le dataset de démonstration.** SQL Lab, base au choix, exécuter :

```sql
SELECT 'Rennes' AS nom, 'Ville' AS type, 225081 AS population, 48.1173 AS lat, -1.6778 AS lon
UNION ALL SELECT 'Brest',   'Ville',  139386, 48.3904, -4.4861
UNION ALL SELECT 'Quimper', 'Ville',   63334, 47.9960, -4.1024
UNION ALL SELECT 'Lorient', 'Ville',   57149, 47.7482, -3.3702
UNION ALL SELECT 'Vannes',  'Ville',   54200, 47.6582, -2.7608
UNION ALL SELECT 'Saint-Malo', 'Ville', 46097, 48.6493, -2.0257
UNION ALL SELECT 'Mont-Saint-Michel', 'Site', 30, 48.6361, -1.5115
UNION ALL SELECT 'Pointe du Raz', 'Site', 0, 48.0390, -4.7357
```

Puis, dans SQL Lab :

1. coller la requête dans l'éditeur, choisir la base et le schéma, cliquer **Exécuter** (les 8 lignes s'affichent dans le panneau de résultats) ;
2. au-dessus des résultats, ouvrir le menu **Enregistrer** (*Save*) → **Enregistrer le dataset** (*Save dataset*). Selon la version de Superset, c'est le bouton **Créer un graphique** (*Create chart*) : il ouvre la même fenêtre ;
3. dans la fenêtre, saisir le nom `demo_sviewer` (*Save as new*), puis **Enregistrer et explorer** (*Save & Explore*).

Superset ouvre alors l'éditeur de graphique sur ce dataset : passer directement à l'étape 2. Le dataset reste disponible plus tard dans le menu **Datasets**. Requête non exécutée = bouton grisé.

**2. Créer le graphique.** Si l'éditeur n'est pas déjà ouvert : menu **Datasets**, clic sur `demo_sviewer`. Puis changer le type de graphique (**Afficher tous les graphiques**) pour **Carte sViewer**.

**3. Trois réglages.** Le panneau de gauche a deux onglets : **Data** (ce qui est demandé à la base : colonnes, requête) et **Customize** (l'apparence : couleurs, légende, carte). Les noms de sections suivent la langue de Superset.

| Onglet | Section | Champ | Valeur |
|---|---|---|---|
| Data | Colonnes | Mode géométrie | `Colonnes Latitude / Longitude` |
| Data | Colonnes | Colonne latitude, Colonne longitude | `lat`, `lon` |
| Customize | Carte | URL sViewer | `https://votre-serveur/sviewer/` ; vide : le graphique cherche `/sviewer/` sur le serveur Superset |

Cliquer **Mettre à jour le graphique** (*Update chart* si Superset est en anglais) : huit points apparaissent sur la carte.

![Onglet Data : mode géométrie, colonnes latitude et longitude ; la carte affiche les 8 points](docs/img/01-data-tab.png)

![Onglet Customize : section Carte avec l'URL sViewer](docs/img/02-customize-tab.png)

**4. Aller un peu plus loin** (chaque réglage se voit tout de suite) :

| Pour… | Onglet → section → champ |
|---|---|
| un libellé sur la carte | Data → Colonnes → *Libellé des entités* : `{{nom}}` |
| une fiche au clic | Data → Fiche au clic → *Champs de la fiche* : `nom`, `population` |
| une couleur par type | Data → Colonnes de symbologie → *Mode de couleur* : par catégorie, puis la colonne `type` |
| des points proportionnels | Data → Colonnes de symbologie → *Colonne taille* : `population` |
| un dégradé | Data → Colonnes de symbologie → *Mode de couleur* : dégradé, *Colonne rampe de couleurs* : `population` |
| cadrer sur les données | Customize → Carte → *Zoom automatique sur les données* coché |

![Couleur par type, taille par population, légende et fiche au clic](docs/img/04-styled-map.png)

![Dégradé sur la population, avec sa légende](docs/img/05-gradient.png)

Enregistrer, ajouter au tableau de bord, puis y mettre un filtre natif sur `type` : la carte ne garde que les lignes filtrées.

![Tableau de bord filtré sur type = Site : un seul point reste sur la carte](docs/img/06-dashboard-filter.png)

**Pas de carte ?** Le graphique dit pourquoi : colonne non choisie, requête vide, sViewer introuvable (renseigner *URL sViewer*), ou iframe bloquée (l'origine de sViewer doit figurer dans `frame-src` : voir *Installation*, étape administrateur).

Les champs un par un : *Créer un graphique — tutoriel*, plus bas.

---

## Prérequis

- Apache Superset 4.x / 5.x avec le feature flag `DYNAMIC_PLUGINS` activé, ou Superset 6.1+ construit avec le graphique (voir *Installation*)
- Une instance sViewer accessible en HTTPS depuis Superset et depuis le navigateur
- Un dataset Superset avec une colonne géométrie (GeoJSON texte issu de `ST_AsGeoJSON`, ou colonnes latitude/longitude séparées)

---

## Installation (administrateur Superset)

### Superset 6.1+ : graphique intégré

Le graphique est compilé avec le frontend de Superset, sans bundle précompilé. Détail dans [INTEGRATION.md](INTEGRATION.md) :

1. copier `src/` et `superset-package.json` (en `package.json`) dans `superset-frontend/plugins/plugin-chart-sviewer/` — pas le `package.json` de ce dépôt, qui entre en conflit avec les dépendances de Superset ;
2. 3 lignes d'enregistrement (dépendance dans `superset-frontend/package.json`, import et `new SviewerChartPlugin().configure({ key: 'sviewer_map' })` dans `MainPreset.ts`) ;
3. `npm install` (met à jour `package-lock.json`), puis construire l'image ;
4. configuration : l'origine de sViewer dans `frame-src` (`TALISMAN_CONFIG`) ; si l'instance utilisait le plugin dynamique, supprimer son entrée `sviewer_map` (Paramètres → Plugins), sinon le graphique est enregistré deux fois.

### Superset 4.x / 5.x : plugin dynamique

**1. Activer les plugins dynamiques**

Dans `superset_config.py` :

```python
FEATURE_FLAGS = {"DYNAMIC_PLUGINS": True}
```

**2. Enregistrer le plugin**

Paramètres → Plugins → Ajouter → coller l'URL du bundle :

```
https://votre-serveur/sviewer/ext/superset/dist/superset-plugin-chart-sviewer.js
```

Clé : `sviewer_map`

**3. Vérifier**

Dans « Nouveau graphique », le type **Carte sViewer** doit apparaître.

---

## Créer un graphique — tutoriel

### Étape 1 — Préparer l'URL sViewer

Ouvrez sViewer, configurez la vue souhaitée :
- fond de carte
- données WMS éventuelles
- zoom et position de départ
- thème (clair/sombre)
- extensions actives (ex. impression)

Cliquez **Partager → Lien** et copiez l'URL.

L'URL peut aussi être relative au serveur Superset (ex. `/sviewer/`). Laissée vide, le
graphique cherche sViewer tout seul (voir *Quel sViewer ?* ci-dessous).

### Étape 2 — Créer le graphique

Dans Superset : **Graphiques → + Graphique → Carte sViewer**

Sélectionnez votre dataset.

### Étape 3 — Configurer

**Section Carte** (onglet Customize)

| Champ | Valeur |
|-------|--------|
| URL sViewer | Collez l'URL de partage copiée à l'étape 1 (ou simplement `https://votre-serveur/sviewer/`) |
| Zoom auto | Coché : recadre la carte à chaque filtre. Non coché : conserve l'étendue initiale de l'URL |

L'URL de partage encode automatiquement : position, zoom, fond de carte, données WMS, thème, extensions actives. Tout est préservé.

**Section Colonnes** (onglet Data)

| Champ | Valeur |
|-------|--------|
| Mode géométrie | `GeoJSON` si votre colonne contient du GeoJSON texte ; `Lat/Lon` si deux colonnes séparées |
| Colonne GeoJSON | Nom de la colonne (ex. `geom`) |
| Libellé des entités | Modèle avec `{{colonne}}`, ex. `{{nom}} ({{commune}})` : texte affiché à côté des entités. Ses colonnes sont demandées automatiquement. Vide : pas de libellé |
| Colonne identifiant | Optionnel. Une valeur unique par entité (ex. `id`), masquée dans la fiche. Toutes les lignes sont affichées sans elle ; utile avec l'échantillon aléatoire |
| Colonne de zoom | Optionnel. Seules les lignes où elle vaut vrai (true, 1, oui…) servent au cadrage de la carte, ex. sans les grands bassins versants. Aucune ligne vraie : tous les objets |

**Section Fiche au clic** (onglet Data)

| Champ | Valeur |
|-------|--------|
| Champs de la fiche | Colonnes affichées au clic sur une entité, dans l'ordre choisi ; un libellé personnalisé renomme le champ. Vide : toutes les colonnes demandées |

**Section Requête** (onglet Data)

| Champ | Valeur |
|-------|--------|
| Filtres | Filtres SQL ad hoc |
| Trier par | Colonne de tri avant application de la limite de lignes |
| Échantillon aléatoire | Sans « Trier par » : lignes tirées au hasard avant la limite, réparties sur tout le territoire. PostgreSQL, SQLite, DuckDB, Trino. Les lignes identiques sont fusionnées : renseigner la colonne identifiant pour toutes les garder |
| Limite de lignes | 2 000 par défaut — ajuster selon la densité des données |

**Section Symbologie** (onglet Customize ; la colonne catégorie, la colonne de groupe, la colonne taille, le mode de couleur et la colonne rampe sont dans la section *Colonnes de symbologie* de l'onglet Data)

| Champ | Valeur |
|-------|--------|
| Mode de couleur | Couleur unique, par catégorie ou dégradé. Vide : déduit des colonnes renseignées |
| Couleur fixe | Couleur appliquée à toutes les entités (mode couleur unique) |
| Colonne catégorie | Colonne texte : une couleur par valeur (palette Tableau 10 + 2) ; au-delà de 12 valeurs, les moins fréquentes en gris |
| Couleurs par catégorie | Une pastille par valeur pour choisir sa couleur (clavier : Tab puis Entrée), ou saisir `valeur:#code; …`. L'emporte sur la palette automatique |
| Colonne de groupe | Optionnel. Sert à la légende (mode par catégorie) et au remplissage par groupe. Grandes familles (ex. Zonages, Parcelles) : la légende devient un arbre, un titre repliable par groupe avec une case pour masquer tout le groupe ; chaque catégorie a sa couleur (pas de gris « Autres ») |
| Colonne taille | Colonne numérique → symboles proportionnels |
| Remplissage | Polygones : rempli (défaut), contour seul (grandes zones qui en recouvrent d'autres ; fiche au clic sur le contour, libellé au centre), ou contour seul pour certains groupes |
| Groupes en contour seul | Avec « contour seul pour certains groupes » : valeurs de la colonne de groupe, séparées par `;` ou `,` |
| Afficher les libellés | Décoché : pas de texte sur la carte, le modèle de libellé est conservé |
| Mode de normalisation (taille) | Racine carrée (défaut), linéaire, log, quantile, Jenks |
| Colonne rampe de couleurs | Colonne numérique → couleur graduée (remplace la couleur fixe) |
| Mode de normalisation (rampe) | Même modes que la taille |
| Palette du dégradé | Viridis, Bleus, Verts, Jaune → Rouge, Rouge → Vert, ou personnalisée (couleurs basse / haute) |
| Couleur basse / haute | Bornes du dégradé personnalisé |

**Couleurs communes au tableau de bord** : dans le tableau de bord, *Modifier → Propriétés → Avancé*, métadonnées JSON, `"label_colors": {"Forêt": "#2ca02c"}`. Elles s'appliquent aux catégories sans couleur choisie dans le graphique, dans le tableau de bord seulement (pas dans l'éditeur du graphique).

**Section Légende** (onglet Customize)

| Champ | Valeur |
|-------|--------|
| Afficher la légende | En bas à gauche de la carte, au-dessus de l'échelle : catégories (avec « Autres ») ou bornes du dégradé |
| Cases à cocher | Le lecteur masque ou affiche chaque catégorie (pour la session) ; la carte n'est pas recadrée. Avec sViewer 0.20.0 ou antérieur, la dernière catégorie visible ne peut pas être masquée |
| Titre de la légende | Vide : nom de la colonne de couleur |
| Ordre des groupes | Groupes à placer en tête, séparés par `;` ou `,` (ex. `Commune; Parcelle`). Les autres suivent dans l'ordre d'apparition |
| Masquées à l'ouverture | Catégories ou groupes décochés à l'ouverture, séparés par `;` ou `,` ; le lecteur peut les recocher. Avec les cases à cocher seulement ; jamais toutes |

**Ordre d'affichage** : sur la carte, le lecteur change l'ordre des catégories (ou des groupes) en les glissant dans la légende, ou avec les boutons ▲ ▼ (clavier) : en haut de la légende = dessiné au-dessus, entre objets du même type (points au-dessus des lignes, lignes au-dessus des polygones). « Ordre auto » revient à l'ordre de la requête. Pour la session seulement.

**Impression** : le bouton d'impression du sViewer (extension `print`) est ajouté automatiquement à la carte : l'export d'image de Superset ne capture pas la carte (iframe d'un autre site). **Légende en image** : le bouton ⤓ de la légende télécharge une image PNG de la légende telle qu'affichée (ordre et cases du lecteur), à joindre à l'impression de la carte, qui ne contient pas la légende.

### Étape 4 — Enregistrer et intégrer au tableau de bord

Enregistrez le graphique, ajoutez-le au tableau de bord. Les filtres natifs Superset s'appliquent automatiquement.

---

## Quel sViewer ?

Le graphique affiche, dans l'ordre :

1. l'URL sViewer du graphique, si elle est renseignée ;
2. sinon, la première URL candidate qui répond, essayée une seule fois par page :
   `HEAD <url>ext/superset/extension.js`, réponse JavaScript attendue ;
3. sinon, un message qui liste les URL essayées et demande l'URL sViewer.

Candidate par défaut : `/sviewer/` sur le serveur Superset (aucune instance publique).
L'attribut `data-sv-source` de l'iframe vaut `chart` ou `auto` ; le champ *URL sViewer*,
vide, affiche « Automatique : … » une fois sViewer trouvé.

Intégrateur (plugin intégré, Superset 6.1+) — autres candidates :

```ts
import { createPlugin } from 'superset-plugin-chart-sviewer';
const SviewerChartPlugin = createPlugin({ sviewerCandidates: ['/sviewer/', '/maps/sviewer/'] });
new SviewerChartPlugin().configure({ key: 'sviewer_map' });
```

`[]` désactive la recherche. Une candidate sur une autre origine doit répondre en CORS et
être autorisée par la directive `connect-src` de Superset ; dans tous les cas, l'origine
de sViewer doit figurer dans `frame-src`.

## Passthrough des paramètres sViewer

L'URL de partage est transmise intégralement à la carte. Tous les paramètres sViewer sont préservés :

| Paramètre | Effet |
|-----------|-------|
| `x`, `y`, `z` | Position et zoom initiaux |
| `lb` | Fond de carte |
| `layers` | Données WMS |
| `theme` | Thème clair/sombre |
| `s=1` | Recherche d'entités par attribut activée dans la carte |
| `q=1` | GetFeatureInfo automatique au centre de la carte |
| `lang` | Langue de l'interface carte |
| `opacity` | Opacité de la couche WMS |
| `ext` | Extensions actives — `superset` est ajouté automatiquement |

Exemple : une URL de partage avec `ext=print,s=1` donne une carte avec le bouton d'impression **et** la recherche d'entités, sans aucune configuration supplémentaire dans le plugin.

---

## Flux de filtres

```
Filtre natif Superset appliqué
  → Superset ré-exécute la requête SQL avec les filtres mergés côté serveur
    → plugin reçoit un sous-ensemble de lignes
      → FeatureCollection mise à jour → postMessage → sViewer redessine
```

Le filtre ne passe pas côté client — seules les entités correspondantes arrivent sur la carte.

**Filtrage croisé depuis la carte** (section Fiche au clic, « Colonne de filtrage croisé ») : 1er clic sur un objet = fiche seulement, et un message rappelle quelques secondes ce que fera le 2e clic ; 2e clic sur le même objet = filtre les autres graphiques du tableau de bord sur sa valeur ; nouveau clic = retire le filtre. La carte se filtre elle-même (Superset n'applique pas un filtre croisé au graphique qui l'émet) et affiche un bandeau « Filtré : colonne = valeur » avec un bouton pour le retirer. Ne filtre que les graphiques dont le jeu de données a une colonne du même nom ; nécessite le filtrage croisé activé dans le tableau de bord. Inactif dans l'éditeur de graphique.

---

## Carte vide, limite de lignes

Quand rien ne peut être dessiné, le graphique dit pourquoi : requête sans ligne, colonne géométrie non choisie, colonne vide, ou géométries invalides (avec le nombre de lignes ignorées et un conseil). Si l'URL sViewer affiche des données WMS, la carte reste affichée et le message apparaît en bandeau. Un bandeau prévient aussi quand la limite de lignes est atteinte (données possiblement tronquées). Une requête sans ligne vide la carte (sViewer récent).

## Graphiques evo et 0.1

Les graphiques créés avec le plugin « evo » (`sviewer_map_evo`) ou la version 0.1 se convertissent une fois, avec l'outil de migration du dépôt annexe du plugin (tag `superset-v0.2.0-final`, procédure dans son `docs/MIGRATION.md`). Le contrôle de la bascule Superset 5 → 6 s'y trouve aussi.

## Limitations connues

| Sujet | État |
|-------|------|
| Filtrage croisé (clic carte → filtre Superset) | Non disponible sur Superset 4.x (`CrossFilter` behavior absent) ; voir *Flux de filtres* |
| Géométries WKT | Non supporté — utiliser `ST_AsGeoJSON` ou colonnes lat/lon |
| Polygones : taille proportionnelle | Ignorée — la taille s'applique aux points uniquement, vous pouvez générer des points dans le Virtual Dataset |

---

## Build (développeurs)

```bash
npm install
npm run build   # → dist/ (plugin dynamique, Superset 4.x / 5.x) + esm/
```

Committer `dist/` après chaque build — les administrateurs déploient sans Node.
`esm/` n'est pas versionné. Il n'est pas utilisé pour Superset 6.1+ : l'image compile `src/` directement (INTEGRATION.md).

```bash
npm run typecheck   # vérification TypeScript
npm run lint        # ESLint
```

Structure de `src/` :

| Dossier | Rôle |
|---|---|
| `core/` | logique pure (réglages, géométries, classes, URL) — ni React ni Superset |
| `superset/` | adaptateur Superset (buildQuery, transformProps, panneau, métadonnées) |
| `chart/` | composant React (iframe sViewer) |
| `plugin.ts` | `createPlugin(options)` → classe du plugin, sans enregistrement |
| `entries/dynamic.ts` | bundle dynamique : s'enregistre sous `sviewer_map` |
| `entries/package.ts` | entrée Superset 6.1+ : exporte la classe, l'intégrateur l'enregistre dans `MainPreset` (manifeste à copier : `superset-package.json`) |

Intégration dans une image Superset 6.1+ : `INTEGRATION.md`. Superset 6.1 local avec le plugin intégré : `dev/README.md`.

Décisions de conception en vigueur (identifiants cités dans le code : D3, O3, M5…) : `DECISIONS.md`.
