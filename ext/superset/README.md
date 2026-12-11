# sViewer — Plugin Apache Superset

Plugin de type graphique natif pour Apache Superset. Affiche des données géographiques issues d'un dataset Superset dans une carte sViewer interactive, embarquée dans le tableau de bord.

Pas de fork Superset. Pas de redémarrage serveur. L'administrateur colle une URL.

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

## Prérequis

- Apache Superset 4.x avec le feature flag `DYNAMIC_PLUGINS` activé
- Une instance sViewer accessible en HTTPS depuis Superset et depuis le navigateur
- Un dataset Superset avec une colonne géométrie (GeoJSON texte issu de `ST_AsGeoJSON`, ou colonnes latitude/longitude séparées)

---

## Installation (administrateur Superset)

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

**Section Carte**

| Champ | Valeur |
|-------|--------|
| URL sViewer | Collez l'URL de partage copiée à l'étape 1 (ou simplement `https://votre-serveur/sviewer/`) |
| Zoom auto | Coché : recadre la carte à chaque filtre. Non coché : conserve l'étendue initiale de l'URL |

L'URL de partage encode automatiquement : position, zoom, fond de carte, données WMS, thème, extensions actives. Tout est préservé.

**Section Colonnes**

| Champ | Valeur |
|-------|--------|
| Mode géométrie | `GeoJSON` si votre colonne contient du GeoJSON texte ; `Lat/Lon` si deux colonnes séparées |
| Colonne GeoJSON | Nom de la colonne (ex. `geom`) |
| Libellé des entités | Modèle avec `{{colonne}}`, ex. `{{nom}} ({{commune}})` : texte affiché à côté des entités. Ses colonnes sont demandées automatiquement. Vide : pas de libellé |
| Colonne identifiant | Optionnel. Une valeur unique par entité (ex. `id`), masquée dans la fiche. Toutes les lignes sont affichées sans elle ; utile avec l'échantillon aléatoire |
| Colonne de zoom | Optionnel. Seules les lignes où elle vaut vrai (true, 1, oui…) servent au cadrage de la carte, ex. sans les grands bassins versants. Aucune ligne vraie : tous les objets |

**Section Fiche au clic**

| Champ | Valeur |
|-------|--------|
| Champs de la fiche | Colonnes affichées au clic sur une entité, dans l'ordre choisi ; un libellé personnalisé renomme le champ. Vide : toutes les colonnes demandées |

**Section Requête**

| Champ | Valeur |
|-------|--------|
| Filtres | Filtres SQL ad hoc |
| Trier par | Colonne de tri avant application de la limite de lignes |
| Échantillon aléatoire | Sans « Trier par » : lignes tirées au hasard avant la limite, réparties sur tout le territoire. PostgreSQL, SQLite, DuckDB, Trino. Les lignes identiques sont fusionnées : renseigner la colonne identifiant pour toutes les garder |
| Limite de lignes | 2 000 par défaut — ajuster selon la densité des données |

**Section Symbologie**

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

**Section Légende**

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

## Migrer les graphiques existants (evo, 0.1)

Les graphiques créés avec le plugin « evo » (`sviewer_map_evo`) ou avec la version 0.1 de ce plugin se convertissent par l'API REST de Superset, sans accès à la base. Les identifiants des graphiques ne changent pas : les tableaux de bord sont intacts.

```bash
# Identifiants : cookie de session d'un administrateur connecté (derrière le proxy
# geOrchestra : outils de développement du navigateur, onglet Réseau, en-tête Cookie
# d'une requête /superset/), ou jeton (connexion base Superset uniquement).
export SUPERSET_COOKIE='JSESSIONID=…; session=…'

# 1. Simulation (par défaut) : liste les graphiques, les règles appliquées, les réglages modifiés
npm run migrate -- --url https://mon-serveur/superset

# 2. Sur des copies d'abord, puis les vrais graphiques
npm run migrate -- --url https://mon-serveur/superset --apply --only 101,102
npm run migrate -- --url https://mon-serveur/superset --apply --all
```

`--apply` enregistre d'abord l'export Superset des graphiques concernés (`sviewer-charts-backup-<date>.zip`, ou `--backup fichier.zip`) : pour revenir en arrière, réimporter ce fichier (Graphiques → Importer). Les graphiques sont ensuite convertis un par un ; arrêt à la première erreur. Un graphique déjà converti n'est plus modifié. Ensuite, ouvrir chaque graphique et le vérifier ; l'enregistrer une fois reconstruit son contexte de requête (rapports, alertes).

À faire sur Superset 5 tant que les deux plugins sont chargés (comparaison avec la version evo), avant la montée en version 6.

Procédure complète (prérequis, vérifications, retour arrière, dépannage, passage à Superset 6) : [docs/MIGRATION.md](docs/MIGRATION.md).

## Limitations connues

| Sujet | État |
|-------|------|
| Cross-filter (clic carte → filtre Superset) | En attente — `CrossFilter` behavior absent de Superset 4.x |
| Géométries WKT | Non supporté — utiliser `ST_AsGeoJSON` ou colonnes lat/lon |
| Polygones : taille proportionnelle | Ignorée — la taille s'applique aux points uniquement, vous pouvez générer des points dans le Virtual Dataset |

---

## Build (développeurs)

```bash
npm install
npm run build   # → dist/ (plugin dynamique, Superset 4.x) + esm/ (paquet, Superset 6.1+)
```

Committer `dist/` après chaque build — les administrateurs déploient sans Node.
`esm/` n'est pas versionné : il est produit pour le paquet.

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
| `entries/package.ts` | paquet : exporte la classe, l'intégrateur l'enregistre dans `MainPreset` |

Superset 6.1 local avec le plugin intégré : voir `dev/README.md`.
