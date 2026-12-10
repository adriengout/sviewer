/**
 * Every UI string of the plugin, in the four sViewer languages.
 * The Messages type makes a missing language a compile error.
 */

export type Lang = 'fr' | 'en' | 'es' | 'de';

type Entry = Record<Lang, string>;

const m = <T extends Record<string, Entry>>(dict: T) => dict;

export const MESSAGES = m({
  // --- Chart metadata (gallery) ---
  chartName: {
    fr: 'Carte sViewer',
    en: 'sViewer Map',
    es: 'Mapa sViewer',
    de: 'sViewer-Karte',
  },
  chartDescription: {
    fr: 'Carte sViewer : données de la requête (GeoJSON ou latitude/longitude) sur fonds et données WMS.',
    en: 'sViewer map: query data (GeoJSON or latitude/longitude) over WMS basemaps and data.',
    es: 'Mapa sViewer: datos de la consulta (GeoJSON o latitud/longitud) sobre mapas base y datos WMS.',
    de: 'sViewer-Karte: Abfragedaten (GeoJSON oder Breite/Länge) über WMS-Grundkarten und -Daten.',
  },

  // --- Sections ---
  sectionQuery: { fr: 'Requête', en: 'Query', es: 'Consulta', de: 'Abfrage' },
  sectionColumns: { fr: 'Colonnes', en: 'Columns', es: 'Columnas', de: 'Spalten' },
  sectionStyleColumns: {
    fr: 'Colonnes de symbologie',
    en: 'Styling columns',
    es: 'Columnas de simbología',
    de: 'Spalten für die Darstellung',
  },
  sectionPopup: { fr: 'Fiche au clic', en: 'Popup', es: 'Ficha al hacer clic', de: 'Popup beim Klicken' },
  sectionSymbology: { fr: 'Symbologie', en: 'Symbology', es: 'Simbología', de: 'Darstellung' },
  sectionMap: { fr: 'Carte', en: 'Map', es: 'Mapa', de: 'Karte' },

  // --- Query ---
  sortCol: { fr: 'Trier par', en: 'Sort by', es: 'Ordenar por', de: 'Sortieren nach' },
  sortColHelp: {
    fr: 'Colonne de tri (appliqué avant la limite de lignes)',
    en: 'Sort column (applied before the row limit)',
    es: 'Columna de ordenación (aplicada antes del límite de filas)',
    de: 'Sortierspalte (vor der Zeilenbegrenzung angewendet)',
  },
  sortDesc: { fr: 'Décroissant', en: 'Descending', es: 'Descendente', de: 'Absteigend' },
  randomSample: { fr: 'Échantillon aléatoire', en: 'Random sample', es: 'Muestra aleatoria', de: 'Zufallsstichprobe' },
  randomSampleHelp: {
    fr: 'Quand le nombre de lignes dépasse la limite : affiche un échantillon réparti sur tout le territoire, au lieu des premières lignes de la table, souvent regroupées au même endroit. Ignoré si « Trier par » est renseigné. Bases PostgreSQL, SQLite, DuckDB, Trino. Les lignes identiques sont fusionnées : choisir une colonne identifiant pour les garder toutes.',
    en: 'When there are more rows than the limit: shows a sample spread over the whole area, instead of the first rows of the table, often bunched in one place. Ignored when "Sort by" is set. PostgreSQL, SQLite, DuckDB, Trino databases. Identical rows are merged: choose an id column to keep them all.',
    es: 'Cuando hay más filas que el límite: muestra una muestra repartida por todo el territorio, en lugar de las primeras filas de la tabla, a menudo agrupadas en un mismo lugar. Se ignora si «Ordenar por» está definido. Bases PostgreSQL, SQLite, DuckDB, Trino. Las filas idénticas se fusionan: elija una columna identificador para conservarlas todas.',
    de: 'Wenn es mehr Zeilen als die Begrenzung gibt: zeigt eine über das ganze Gebiet verteilte Stichprobe statt der ersten Zeilen der Tabelle, die oft an einem Ort liegen. Wird ignoriert, wenn „Sortieren nach“ gesetzt ist. Datenbanken PostgreSQL, SQLite, DuckDB, Trino. Gleiche Zeilen werden zusammengeführt: eine ID-Spalte wählen, um alle zu behalten.',
  },

  // --- Geometry ---
  geomMode: { fr: 'Mode géométrie', en: 'Geometry mode', es: 'Modo de geometría', de: 'Geometriemodus' },
  geomModeHelp: {
    fr: 'Comment la géométrie est stockée dans le jeu de données',
    en: 'How the geometry is stored in the dataset',
    es: 'Cómo se almacena la geometría en el conjunto de datos',
    de: 'Wie die Geometrie im Datensatz gespeichert ist',
  },
  geomModeGeojson: { fr: 'Colonne GeoJSON', en: 'GeoJSON column', es: 'Columna GeoJSON', de: 'GeoJSON-Spalte' },
  geomModeLatlon: {
    fr: 'Colonnes Latitude / Longitude',
    en: 'Latitude / Longitude columns',
    es: 'Columnas Latitud / Longitud',
    de: 'Spalten Breite / Länge',
  },
  geomCol: { fr: 'Colonne GeoJSON', en: 'GeoJSON column', es: 'Columna GeoJSON', de: 'GeoJSON-Spalte' },
  geomColHelp: {
    fr: 'Colonne contenant la géométrie GeoJSON (sortie ST_AsGeoJSON)',
    en: 'Column holding the GeoJSON geometry (ST_AsGeoJSON output)',
    es: 'Columna con la geometría GeoJSON (salida de ST_AsGeoJSON)',
    de: 'Spalte mit der GeoJSON-Geometrie (Ausgabe von ST_AsGeoJSON)',
  },
  latCol: { fr: 'Colonne latitude', en: 'Latitude column', es: 'Columna de latitud', de: 'Spalte Breite' },
  latColHelp: {
    fr: 'Colonne contenant la latitude (EPSG:4326)',
    en: 'Column holding the latitude (EPSG:4326)',
    es: 'Columna con la latitud (EPSG:4326)',
    de: 'Spalte mit der Breite (EPSG:4326)',
  },
  lonCol: { fr: 'Colonne longitude', en: 'Longitude column', es: 'Columna de longitud', de: 'Spalte Länge' },
  lonColHelp: {
    fr: 'Colonne contenant la longitude (EPSG:4326)',
    en: 'Column holding the longitude (EPSG:4326)',
    es: 'Columna con la longitud (EPSG:4326)',
    de: 'Spalte mit der Länge (EPSG:4326)',
  },
  idCol: {
    fr: 'Colonne identifiant (optionnel)',
    en: 'Id column (optional)',
    es: 'Columna identificador (opcional)',
    de: 'ID-Spalte (optional)',
  },
  idColHelp: {
    fr: 'Une valeur unique par entité (ex. : id, SIRET). Masquée dans la fiche. Utile avec l\'échantillon aléatoire, qui sinon fusionne les lignes identiques.',
    en: 'One unique value per feature (e.g. id, company number). Hidden in the popup. Useful with the random sample, which otherwise merges identical rows.',
    es: 'Un valor único por entidad (p. ej. id, NIF). Oculto en la ficha. Útil con la muestra aleatoria, que si no fusiona las filas idénticas.',
    de: 'Ein eindeutiger Wert pro Objekt (z. B. ID, Handelsregisternummer). Im Popup ausgeblendet. Nützlich mit der Zufallsstichprobe, die sonst gleiche Zeilen zusammenführt.',
  },
  labelTemplate: {
    fr: 'Libellé des entités (optionnel)',
    en: 'Feature label (optional)',
    es: 'Etiqueta de las entidades (opcional)',
    de: 'Objektbeschriftung (optional)',
  },
  labelTemplateHelp: {
    fr: 'Modèle avec {{nom_colonne}}, ex. : {{nom}} ({{commune}}). Les colonnes du modèle sont demandées automatiquement (cliquer « Mettre à jour le graphique » après modification). Vide : pas de libellé sur la carte.',
    en: 'Template with {{column_name}}, e.g. {{name}} ({{town}}). The template\'s columns are queried automatically (click "Update chart" after a change). Empty: no label on the map.',
    es: 'Plantilla con {{nombre_columna}}, p. ej. {{nombre}} ({{municipio}}). Las columnas de la plantilla se consultan automáticamente (pulse «Actualizar gráfico» tras un cambio). Vacío: sin etiqueta en el mapa.',
    de: 'Vorlage mit {{spaltenname}}, z. B. {{name}} ({{gemeinde}}). Die Spalten der Vorlage werden automatisch abgefragt (nach einer Änderung „Diagramm aktualisieren“ klicken). Leer: keine Beschriftung auf der Karte.',
  },
  labelTemplatePlaceholder: {
    fr: '{{nom}} ({{commune}})',
    en: '{{name}} ({{town}})',
    es: '{{nombre}} ({{municipio}})',
    de: '{{name}} ({{gemeinde}})',
  },

  // --- Popup ---
  popupColumns: { fr: 'Champs de la fiche', en: 'Popup fields', es: 'Campos de la ficha', de: 'Popup-Felder' },
  popupColumnsHelp: {
    fr: 'Colonnes affichées au clic sur une entité, dans cet ordre. Un libellé personnalisé renomme le champ. Vide : toutes les colonnes demandées.',
    en: 'Columns shown when a feature is clicked, in this order. A custom label renames the field. Empty: every queried column.',
    es: 'Columnas mostradas al hacer clic en una entidad, en este orden. Una etiqueta personalizada renombra el campo. Vacío: todas las columnas consultadas.',
    de: 'Spalten, die beim Klick auf ein Objekt angezeigt werden, in dieser Reihenfolge. Eine eigene Beschriftung benennt das Feld um. Leer: alle abgefragten Spalten.',
  },

  // --- Symbology ---
  featureColor: { fr: 'Couleur fixe', en: 'Fixed color', es: 'Color fijo', de: 'Feste Farbe' },
  featureColorHelp: {
    fr: 'Couleur appliquée à toutes les géométries (ignorée si une rampe est configurée)',
    en: 'Color for all geometries (ignored when a color ramp is set)',
    es: 'Color para todas las geometrías (ignorado si hay una rampa de color)',
    de: 'Farbe für alle Geometrien (ignoriert, wenn ein Farbverlauf gesetzt ist)',
  },
  sizeCol: {
    fr: 'Colonne taille (symboles proportionnels)',
    en: 'Size column (proportional symbols)',
    es: 'Columna de tamaño (símbolos proporcionales)',
    de: 'Größenspalte (proportionale Symbole)',
  },
  sizeColHelp: {
    fr: 'Colonne numérique utilisée pour calculer la taille des symboles',
    en: 'Numeric column used to size the symbols',
    es: 'Columna numérica usada para el tamaño de los símbolos',
    de: 'Numerische Spalte für die Symbolgröße',
  },
  sizeMode: {
    fr: 'Mode de normalisation (taille)',
    en: 'Normalisation (size)',
    es: 'Normalización (tamaño)',
    de: 'Normalisierung (Größe)',
  },
  sizeModeHelp: {
    fr: 'Méthode de normalisation valeur → rayon',
    en: 'How values map to radius',
    es: 'Cómo los valores se convierten en radio',
    de: 'Wie Werte auf den Radius abgebildet werden',
  },
  colorRampCol: {
    fr: 'Colonne rampe de couleurs (optionnel)',
    en: 'Color ramp column (optional)',
    es: 'Columna de rampa de color (opcional)',
    de: 'Spalte für Farbverlauf (optional)',
  },
  colorRampColHelp: {
    fr: 'Colonne numérique pour la couleur graduée — remplace la couleur fixe',
    en: 'Numeric column for graduated color — replaces the fixed color',
    es: 'Columna numérica para color graduado — sustituye al color fijo',
    de: 'Numerische Spalte für abgestufte Farbe — ersetzt die feste Farbe',
  },
  colorRampMode: {
    fr: 'Mode de normalisation (rampe)',
    en: 'Normalisation (ramp)',
    es: 'Normalización (rampa)',
    de: 'Normalisierung (Verlauf)',
  },
  colorRampModeHelp: {
    fr: 'Méthode de normalisation valeur → couleur',
    en: 'How values map to color',
    es: 'Cómo los valores se convierten en color',
    de: 'Wie Werte auf die Farbe abgebildet werden',
  },
  colorRampLow: {
    fr: 'Couleur basse (rampe)',
    en: 'Low color (ramp)',
    es: 'Color bajo (rampa)',
    de: 'Farbe niedrig (Verlauf)',
  },
  colorRampLowHelp: {
    fr: 'Couleur pour les valeurs les plus faibles',
    en: 'Color for the lowest values',
    es: 'Color para los valores más bajos',
    de: 'Farbe für die niedrigsten Werte',
  },
  colorRampHigh: {
    fr: 'Couleur haute (rampe)',
    en: 'High color (ramp)',
    es: 'Color alto (rampa)',
    de: 'Farbe hoch (Verlauf)',
  },
  colorRampHighHelp: {
    fr: 'Couleur pour les valeurs les plus élevées',
    en: 'Color for the highest values',
    es: 'Color para los valores más altos',
    de: 'Farbe für die höchsten Werte',
  },

  // --- Normalisation modes ---
  modeSqrt: {
    fr: 'Racine carrée (défaut)',
    en: 'Square root (default)',
    es: 'Raíz cuadrada (por defecto)',
    de: 'Quadratwurzel (Standard)',
  },
  modeLinear: { fr: 'Linéaire', en: 'Linear', es: 'Lineal', de: 'Linear' },
  modeLog: { fr: 'Logarithmique', en: 'Logarithmic', es: 'Logarítmica', de: 'Logarithmisch' },
  modeQuantile: { fr: 'Quantile', en: 'Quantile', es: 'Cuantil', de: 'Quantil' },
  modeJenks: {
    fr: 'Jenks (coupures naturelles)',
    en: 'Jenks (natural breaks)',
    es: 'Jenks (cortes naturales)',
    de: 'Jenks (natürliche Grenzen)',
  },
  modeRank: { fr: 'Rang (continu)', en: 'Rank (continuous)', es: 'Rango (continuo)', de: 'Rang (stetig)' },

  // --- Map ---
  autoZoom: {
    fr: 'Zoom automatique sur les données',
    en: 'Auto zoom to data',
    es: 'Zoom automático a los datos',
    de: 'Automatisch auf Daten zoomen',
  },
  autoZoomHelp: {
    fr: 'Coché : recadre la carte à chaque mise à jour des données (utile pour les filtres). Non coché : recadre uniquement au premier chargement.',
    en: 'Checked: fits the map on every data update (useful with filters). Unchecked: fits only on first load.',
    es: 'Marcado: encuadra el mapa en cada actualización de datos (útil con filtros). Sin marcar: solo en la primera carga.',
    de: 'Aktiviert: passt die Karte bei jeder Datenänderung an (nützlich mit Filtern). Deaktiviert: nur beim ersten Laden.',
  },
  sviewerUrl: { fr: 'URL sViewer', en: 'sViewer URL', es: 'URL de sViewer', de: 'sViewer-URL' },
  sviewerUrlHelp: {
    fr: 'URL de base (ex. https://mon-serveur/sviewer/ ou /sviewer/) ou URL de partage complète. Si vous collez une URL de partage, l\'étendue, le fond de carte et le thème sont repris automatiquement. Vide : sViewer recherché automatiquement sur ce serveur.',
    en: 'Base URL (e.g. https://my-server/sviewer/ or /sviewer/) or a full share URL. A pasted share URL brings its extent, basemap and theme. Empty: sViewer is looked up automatically on this server.',
    es: 'URL base (p. ej. https://mi-servidor/sviewer/ o /sviewer/) o una URL de compartir completa. Una URL de compartir aporta su extensión, mapa base y tema. Vacío: sViewer se busca automáticamente en este servidor.',
    de: 'Basis-URL (z. B. https://mein-server/sviewer/ oder /sviewer/) oder vollständige Teilen-URL. Eine eingefügte Teilen-URL übernimmt Ausschnitt, Grundkarte und Thema. Leer: sViewer wird automatisch auf diesem Server gesucht.',
  },
  sviewerAuto: {
    fr: 'Automatique :',
    en: 'Automatic:',
    es: 'Automático:',
    de: 'Automatisch:',
  },
  sviewerUrlPlaceholder: {
    fr: 'https://mon-serveur/sviewer/',
    en: 'https://my-server/sviewer/',
    es: 'https://mi-servidor/sviewer/',
    de: 'https://mein-server/sviewer/',
  },

  // --- Chart messages ---
  needUrl: {
    fr: 'Configurez l\'URL sViewer dans les paramètres du graphique',
    en: 'Set the sViewer URL in the chart settings',
    es: 'Indique la URL de sViewer en la configuración del gráfico',
    de: 'Legen Sie die sViewer-URL in den Diagrammeinstellungen fest',
  },
  searching: {
    fr: 'Recherche de sViewer…',
    en: 'Looking for sViewer…',
    es: 'Buscando sViewer…',
    de: 'sViewer wird gesucht…',
  },
  notFoundAt: {
    fr: 'Aucun sViewer trouvé à :',
    en: 'No sViewer found at:',
    es: 'No se encontró sViewer en:',
    de: 'Kein sViewer gefunden unter:',
  },
  noData: { fr: 'Aucune donnée', en: 'No data', es: 'Sin datos', de: 'Keine Daten' },
  iframeTitle: {
    fr: 'Carte sViewer',
    en: 'sViewer map',
    es: 'Mapa sViewer',
    de: 'sViewer-Karte',
  },
});

export type MessageKey = keyof typeof MESSAGES;
