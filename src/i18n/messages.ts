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
  sectionLegend: { fr: 'Légende', en: 'Legend', es: 'Leyenda', de: 'Legende' },

  // --- Query ---
  sortCol: { fr: 'Trier par', en: 'Sort by', es: 'Ordenar por', de: 'Sortieren nach' },
  sortColHelp: {
    fr: 'À utiliser si la limite de lignes est atteinte et que certaines lignes doivent passer en priorité (ex. les plus grandes surfaces). Trie les lignes avant d\'appliquer la limite.',
    en: 'Use when the row limit is reached and some rows must come first (e.g. the largest areas). Sorts the rows before the limit applies.',
    es: 'Úselo si se alcanza el límite de filas y algunas filas deben tener prioridad (p. ej. las superficies más grandes). Ordena las filas antes de aplicar el límite.',
    de: 'Verwenden, wenn die Zeilenbegrenzung erreicht wird und bestimmte Zeilen Vorrang haben sollen (z. B. die größten Flächen). Sortiert die Zeilen vor der Begrenzung.',
  },
  sortDescHelp: {
    fr: 'Coché : les plus grandes valeurs d\'abord.',
    en: 'Checked: largest values first.',
    es: 'Marcado: primero los valores más grandes.',
    de: 'Aktiviert: größte Werte zuerst.',
  },
  sortDesc: { fr: 'Décroissant', en: 'Descending', es: 'Descendente', de: 'Absteigend' },
  rowLimitHelp: {
    fr: 'Nombre maximum de lignes chargées (2 000 par défaut). Au-delà, voir « Trier par » ou « Échantillon aléatoire ».',
    en: 'Maximum number of rows loaded (2,000 by default). Beyond it, see "Sort by" or "Random sample".',
    es: 'Número máximo de filas cargadas (2 000 por defecto). Más allá, vea «Ordenar por» o «Muestra aleatoria».',
    de: 'Höchstzahl geladener Zeilen (Standard 2 000). Darüber hinaus siehe „Sortieren nach“ oder „Zufallsstichprobe“.',
  },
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
    fr: 'Colonne GeoJSON : géométrie stockée en GeoJSON texte (ex. ST_AsGeoJSON(geom) dans un jeu de données virtuel PostGIS) ; points, lignes et polygones. Latitude / Longitude : points décrits par deux colonnes numériques en degrés (EPSG:4326).',
    en: 'GeoJSON column: geometry stored as GeoJSON text (e.g. ST_AsGeoJSON(geom) in a PostGIS virtual dataset); points, lines and polygons. Latitude / Longitude: points given by two numeric columns in degrees (EPSG:4326).',
    es: 'Columna GeoJSON: geometría almacenada como texto GeoJSON (p. ej. ST_AsGeoJSON(geom) en un conjunto de datos virtual PostGIS); puntos, líneas y polígonos. Latitud / Longitud: puntos descritos por dos columnas numéricas en grados (EPSG:4326).',
    de: 'GeoJSON-Spalte: Geometrie als GeoJSON-Text gespeichert (z. B. ST_AsGeoJSON(geom) in einem virtuellen PostGIS-Datensatz); Punkte, Linien und Polygone. Breite / Länge: Punkte aus zwei numerischen Spalten in Grad (EPSG:4326).',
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
    fr: 'Colonne contenant la géométrie en GeoJSON, en coordonnées WGS84 (ex. ST_AsGeoJSON(ST_Transform(geom, 4326)) AS geojson).',
    en: 'Column holding the geometry as GeoJSON, in WGS84 coordinates (e.g. ST_AsGeoJSON(ST_Transform(geom, 4326)) AS geojson).',
    es: 'Columna con la geometría en GeoJSON, en coordenadas WGS84 (p. ej. ST_AsGeoJSON(ST_Transform(geom, 4326)) AS geojson).',
    de: 'Spalte mit der Geometrie als GeoJSON, in WGS84-Koordinaten (z. B. ST_AsGeoJSON(ST_Transform(geom, 4326)) AS geojson).',
  },
  latCol: { fr: 'Colonne latitude', en: 'Latitude column', es: 'Columna de latitud', de: 'Spalte Breite' },
  latColHelp: {
    fr: 'Latitude en degrés décimaux (EPSG:4326), ex. 48.11.',
    en: 'Latitude in decimal degrees (EPSG:4326), e.g. 48.11.',
    es: 'Latitud en grados decimales (EPSG:4326), p. ej. 48.11.',
    de: 'Breite in Dezimalgrad (EPSG:4326), z. B. 48.11.',
  },
  lonCol: { fr: 'Colonne longitude', en: 'Longitude column', es: 'Columna de longitud', de: 'Spalte Länge' },
  lonColHelp: {
    fr: 'Longitude en degrés décimaux (EPSG:4326), ex. -1.68.',
    en: 'Longitude in decimal degrees (EPSG:4326), e.g. -1.68.',
    es: 'Longitud en grados decimales (EPSG:4326), p. ej. -1.68.',
    de: 'Länge in Dezimalgrad (EPSG:4326), z. B. -1.68.',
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
    fr: 'Champs affichés au clic sur une entité, et leur ordre (glisser pour réordonner). Pour renommer un champ : onglet « SQL personnalisé » avec le nom de la colonne comme expression, puis le crayon pour le libellé. Vide : toutes les colonnes chargées.',
    en: 'Fields shown when a feature is clicked, and their order (drag to reorder). To rename a field: "Custom SQL" tab with the column name as expression, then the pencil for the label. Empty: every loaded column.',
    es: 'Campos mostrados al hacer clic en una entidad, y su orden (arrastre para reordenar). Para renombrar un campo: pestaña «SQL personalizado» con el nombre de la columna como expresión y luego el lápiz para la etiqueta. Vacío: todas las columnas cargadas.',
    de: 'Felder, die beim Klick auf ein Objekt angezeigt werden, und ihre Reihenfolge (zum Umordnen ziehen). Feld umbenennen: Reiter „Benutzerdefiniertes SQL“ mit dem Spaltennamen als Ausdruck, dann der Stift für die Beschriftung. Leer: alle geladenen Spalten.',
  },

  // --- Colour mode ---
  colorMode: { fr: 'Mode de couleur', en: 'Colour mode', es: 'Modo de color', de: 'Farbmodus' },
  colorModeHelp: {
    fr: 'Couleur unique : tous les objets ont le même sens (ex. tous les captages). Par catégorie : une colonne texte classe les objets en types (ex. type de zone, culture, statut) ; une couleur par valeur. Dégradé : une colonne numérique mesure une intensité (ex. surface, population) ; du plus clair (valeur basse) au plus foncé (valeur haute). Vide : déduit des colonnes renseignées (graphiques créés avant cette option).',
    en: 'Single colour: every feature means the same (e.g. all water intakes). By category: a text column sorts features into types (e.g. zone type, crop, status); one colour per value. Gradient: a numeric column measures an intensity (e.g. area, population); from light (low value) to dark (high value). Empty: derived from the columns filled in (charts made before this option).',
    es: 'Color único: todas las entidades significan lo mismo (p. ej. todas las captaciones). Por categoría: una columna de texto clasifica las entidades por tipos (p. ej. tipo de zona, cultivo, estado); un color por valor. Degradado: una columna numérica mide una intensidad (p. ej. superficie, población); del más claro (valor bajo) al más oscuro (valor alto). Vacío: deducido de las columnas indicadas (gráficos creados antes de esta opción).',
    de: 'Einheitliche Farbe: alle Objekte bedeuten dasselbe (z. B. alle Wasserfassungen). Nach Kategorie: eine Textspalte ordnet die Objekte Typen zu (z. B. Zonentyp, Kultur, Status); eine Farbe pro Wert. Verlauf: eine numerische Spalte misst eine Intensität (z. B. Fläche, Bevölkerung); von hell (niedriger Wert) bis dunkel (hoher Wert). Leer: aus den ausgefüllten Spalten abgeleitet (Diagramme von vor dieser Option).',
  },
  colorModeAuto: {
    fr: 'Automatique (selon les colonnes renseignées)',
    en: 'Automatic (from the columns filled in)',
    es: 'Automático (según las columnas indicadas)',
    de: 'Automatisch (nach den ausgefüllten Spalten)',
  },
  colorModeFixed: { fr: 'Couleur unique', en: 'Single colour', es: 'Color único', de: 'Einheitliche Farbe' },
  colorModeCategory: { fr: 'Par catégorie', en: 'By category', es: 'Por categoría', de: 'Nach Kategorie' },
  colorModeRamp: {
    fr: 'Dégradé selon une valeur numérique',
    en: 'Gradient by a numeric value',
    es: 'Degradado según un valor numérico',
    de: 'Verlauf nach einem Zahlenwert',
  },
  colorCatCol: { fr: 'Colonne catégorie', en: 'Category column', es: 'Columna de categoría', de: 'Kategoriespalte' },
  colorCatColHelp: {
    fr: 'Colonne texte qui classe les objets en types (ex. type, statut). Une couleur par valeur ; au-delà de 12 valeurs, les moins fréquentes sont en gris.',
    en: 'Text column sorting features into types (e.g. type, status). One colour per value; past 12 values, the least frequent are grey.',
    es: 'Columna de texto que clasifica las entidades por tipos (p. ej. tipo, estado). Un color por valor; más allá de 12 valores, los menos frecuentes van en gris.',
    de: 'Textspalte, die die Objekte Typen zuordnet (z. B. Typ, Status). Eine Farbe pro Wert; ab 12 Werten sind die seltensten grau.',
  },

  // --- Symbology ---
  featureColor: { fr: 'Couleur fixe', en: 'Fixed color', es: 'Color fijo', de: 'Feste Farbe' },
  featureColorHelp: {
    fr: 'Couleur de tous les objets (ignorée si une colonne de dégradé est choisie).',
    en: 'Colour of every feature (ignored when a gradient column is chosen).',
    es: 'Color de todas las entidades (se ignora si se elige una columna de degradado).',
    de: 'Farbe aller Objekte (ignoriert, wenn eine Verlaufsspalte gewählt ist).',
  },
  sizeCol: {
    fr: 'Colonne taille (symboles proportionnels)',
    en: 'Size column (proportional symbols)',
    es: 'Columna de tamaño (símbolos proporcionales)',
    de: 'Größenspalte (proportionale Symbole)',
  },
  sizeColHelp: {
    fr: 'Pour les points seulement. À utiliser si une colonne numérique doit se lire par la taille du symbole (ex. nombre d\'animaux par élevage). Sans colonne, tous les points ont la même taille.',
    en: 'Points only. Use when a numeric column should read as symbol size (e.g. number of animals per farm). Without a column, every point has the same size.',
    es: 'Solo para puntos. Úselo si una columna numérica debe leerse por el tamaño del símbolo (p. ej. número de animales por explotación). Sin columna, todos los puntos tienen el mismo tamaño.',
    de: 'Nur für Punkte. Verwenden, wenn eine numerische Spalte über die Symbolgröße gelesen werden soll (z. B. Tierzahl pro Betrieb). Ohne Spalte haben alle Punkte dieselbe Größe.',
  },
  sizeMode: {
    fr: 'Mode de normalisation (taille)',
    en: 'Normalisation (size)',
    es: 'Normalización (tamaño)',
    de: 'Normalisierung (Größe)',
  },
  sizeModeHelp: {
    fr: 'Comment les valeurs sont réparties entre la plus petite et la plus grande taille. Linéaire : écarts réguliers. Racine carrée : atténue l\'effet des très grandes valeurs. Logarithmique : atténue encore plus, pour des valeurs très étalées (de 1 à 100 000). Quantile ou Rang : selon le classement des valeurs, sans tenir compte des écarts. Jenks : 5 classes regroupant les valeurs proches.',
    en: 'How values spread between the smallest and the largest size. Linear: even steps. Square root: softens very large values. Logarithmic: softens even more, for widely spread values (1 to 100,000). Quantile or Rank: by the values\' order, ignoring gaps. Jenks: 5 classes grouping close values.',
    es: 'Cómo se reparten los valores entre el tamaño más pequeño y el más grande. Lineal: pasos regulares. Raíz cuadrada: atenúa los valores muy grandes. Logarítmico: atenúa aún más, para valores muy dispersos (de 1 a 100 000). Cuantil o Rango: según el orden de los valores, sin tener en cuenta las diferencias. Jenks: 5 clases que agrupan valores cercanos.',
    de: 'Wie die Werte zwischen kleinster und größter Größe verteilt werden. Linear: gleichmäßige Schritte. Quadratwurzel: dämpft sehr große Werte. Logarithmisch: dämpft noch stärker, für weit gestreute Werte (1 bis 100 000). Quantil oder Rang: nach der Reihenfolge der Werte, ohne Abstände. Jenks: 5 Klassen mit nahe beieinander liegenden Werten.',
  },
  colorRampCol: {
    fr: 'Colonne rampe de couleurs (optionnel)',
    en: 'Color ramp column (optional)',
    es: 'Columna de rampa de color (opcional)',
    de: 'Spalte für Farbverlauf (optional)',
  },
  colorRampColHelp: {
    fr: 'Colonne numérique qui mesure une intensité (ex. surface, population). Valeur basse : couleur claire ; valeur haute : couleur foncée. Remplace la couleur fixe.',
    en: 'Numeric column measuring an intensity (e.g. area, population). Low value: light colour; high value: dark colour. Replaces the fixed colour.',
    es: 'Columna numérica que mide una intensidad (p. ej. superficie, población). Valor bajo: color claro; valor alto: color oscuro. Sustituye al color fijo.',
    de: 'Numerische Spalte, die eine Intensität misst (z. B. Fläche, Bevölkerung). Niedriger Wert: helle Farbe; hoher Wert: dunkle Farbe. Ersetzt die feste Farbe.',
  },
  colorRampMode: {
    fr: 'Mode de normalisation (rampe)',
    en: 'Normalisation (ramp)',
    es: 'Normalización (rampa)',
    de: 'Normalisierung (Verlauf)',
  },
  colorRampModeHelp: {
    fr: 'Comment les valeurs sont réparties sur le dégradé. Linéaire : écarts réguliers. Racine carrée : atténue l\'effet des très grandes valeurs. Logarithmique : atténue encore plus, pour des valeurs très étalées (de 1 à 100 000). Quantile ou Rang : selon le classement des valeurs, sans tenir compte des écarts. Jenks : 5 classes regroupant les valeurs proches.',
    en: 'How values spread over the gradient. Linear: even steps. Square root: softens very large values. Logarithmic: softens even more, for widely spread values (1 to 100,000). Quantile or Rank: by the values\' order, ignoring gaps. Jenks: 5 classes grouping close values.',
    es: 'Cómo se reparten los valores en el degradado. Lineal: pasos regulares. Raíz cuadrada: atenúa los valores muy grandes. Logarítmico: atenúa aún más, para valores muy dispersos (de 1 a 100 000). Cuantil o Rango: según el orden de los valores, sin tener en cuenta las diferencias. Jenks: 5 clases que agrupan valores cercanos.',
    de: 'Wie die Werte über den Verlauf verteilt werden. Linear: gleichmäßige Schritte. Quadratwurzel: dämpft sehr große Werte. Logarithmisch: dämpft noch stärker, für weit gestreute Werte (1 bis 100 000). Quantil oder Rang: nach der Reihenfolge der Werte, ohne Abstände. Jenks: 5 Klassen mit nahe beieinander liegenden Werten.',
  },
  colorCatColors: { fr: 'Couleurs par catégorie', en: 'Category colours', es: 'Colores por categoría', de: 'Farben nach Kategorie' },
  colorCatColorsHelp: {
    fr: 'Pour imposer la couleur de certaines valeurs : cliquer sur la pastille d\'une valeur. Une couleur choisie ici l\'emporte sur celles du tableau de bord ; les autres valeurs prennent la palette automatique.',
    en: 'To set the colour of some values: click a value\'s swatch. A colour chosen here wins over the dashboard\'s; other values take the automatic palette.',
    es: 'Para imponer el color de algunos valores: haga clic en la muestra de un valor. Un color elegido aquí prevalece sobre los del panel; los demás valores toman la paleta automática.',
    de: 'Um die Farbe bestimmter Werte festzulegen: auf das Farbfeld eines Wertes klicken. Eine hier gewählte Farbe hat Vorrang vor denen des Dashboards; andere Werte erhalten die automatische Palette.',
  },
  catColorsChooseCol: {
    fr: 'Choisissez d\'abord une colonne catégorie.',
    en: 'Choose a category column first.',
    es: 'Elija primero una columna de categoría.',
    de: 'Zuerst eine Kategoriespalte wählen.',
  },
  catColorsRun: {
    fr: 'Cliquez sur « Mettre à jour le graphique » pour afficher les catégories.',
    en: 'Click "Update chart" to list the categories.',
    es: 'Pulse «Actualizar gráfico» para mostrar las categorías.',
    de: '„Diagramm aktualisieren“ klicken, um die Kategorien anzuzeigen.',
  },
  catColorsSwatch: { fr: 'Couleur de {cat}', en: 'Colour of {cat}', es: 'Color de {cat}', de: 'Farbe von {cat}' },
  catColorsReset: {
    fr: 'Couleur automatique pour {cat}',
    en: 'Automatic colour for {cat}',
    es: 'Color automático para {cat}',
    de: 'Automatische Farbe für {cat}',
  },
  catColorsResetAll: { fr: 'Tout réinitialiser', en: 'Reset all', es: 'Restablecer todo', de: 'Alle zurücksetzen' },
  catColorsMore: {
    fr: '… et {n} autres catégories (gris par défaut)',
    en: '… and {n} more categories (grey by default)',
    es: '… y {n} categorías más (gris por defecto)',
    de: '… und {n} weitere Kategorien (standardmäßig grau)',
  },
  catColorsManual: {
    fr: 'Ou saisir les codes : valeur:#code, séparés par ;',
    en: 'Or type the codes: value:#code, separated by ;',
    es: 'O escriba los códigos: valor:#código, separados por ;',
    de: 'Oder die Codes eingeben: Wert:#Code, getrennt durch ;',
  },
  catColorsManualPlaceholder: {
    fr: 'Forêt:#2ca02c; Prairie:#bcbd22',
    en: 'Forest:#2ca02c; Meadow:#bcbd22',
    es: 'Bosque:#2ca02c; Pradera:#bcbd22',
    de: 'Wald:#2ca02c; Wiese:#bcbd22',
  },
  emptyCategory: { fr: '(vide)', en: '(empty)', es: '(vacío)', de: '(leer)' },
  colorRampPalette: { fr: 'Palette du dégradé', en: 'Gradient palette', es: 'Paleta del degradado', de: 'Verlaufspalette' },
  colorRampPaletteHelp: {
    fr: 'Palette prédéfinie, ou « Personnalisée » pour choisir les couleurs basse et haute.',
    en: 'Predefined palette, or "Custom" to choose the low and high colours.',
    es: 'Paleta predefinida, o «Personalizada» para elegir los colores bajo y alto.',
    de: 'Vordefinierte Palette oder „Benutzerdefiniert“, um die untere und obere Farbe zu wählen.',
  },
  paletteCustom: {
    fr: 'Personnalisée (basse / haute)',
    en: 'Custom (low / high)',
    es: 'Personalizada (baja / alta)',
    de: 'Benutzerdefiniert (unten / oben)',
  },
  paletteViridis: {
    fr: 'Viridis (violet → jaune)',
    en: 'Viridis (purple → yellow)',
    es: 'Viridis (violeta → amarillo)',
    de: 'Viridis (violett → gelb)',
  },
  paletteBlues: { fr: 'Bleus', en: 'Blues', es: 'Azules', de: 'Blautöne' },
  paletteGreens: { fr: 'Verts', en: 'Greens', es: 'Verdes', de: 'Grüntöne' },
  paletteYlOrRd: { fr: 'Jaune → Rouge', en: 'Yellow → Red', es: 'Amarillo → Rojo', de: 'Gelb → Rot' },
  paletteRdYlGn: { fr: 'Rouge → Vert', en: 'Red → Green', es: 'Rojo → Verde', de: 'Rot → Grün' },
  colorRampLow: {
    fr: 'Couleur basse (rampe)',
    en: 'Low color (ramp)',
    es: 'Color bajo (rampa)',
    de: 'Farbe niedrig (Verlauf)',
  },
  colorRampLowHelp: {
    fr: 'Couleur des valeurs les plus faibles.',
    en: 'Colour of the lowest values.',
    es: 'Color de los valores más bajos.',
    de: 'Farbe der niedrigsten Werte.',
  },
  colorRampHigh: {
    fr: 'Couleur haute (rampe)',
    en: 'High color (ramp)',
    es: 'Color alto (rampa)',
    de: 'Farbe hoch (Verlauf)',
  },
  colorRampHighHelp: {
    fr: 'Couleur des valeurs les plus élevées.',
    en: 'Colour of the highest values.',
    es: 'Color de los valores más altos.',
    de: 'Farbe der höchsten Werte.',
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
    fr: 'À utiliser si la carte doit suivre les filtres du tableau de bord (ex. filtrer une commune recadre sur ses objets). Coché : recadre à chaque mise à jour des données. Décoché : recadre seulement au premier chargement.',
    en: 'Use when the map should follow the dashboard filters (e.g. filtering a town zooms to its features). Checked: zooms on every data update. Unchecked: only on first load.',
    es: 'Úselo si el mapa debe seguir los filtros del panel (p. ej. filtrar un municipio encuadra sus entidades). Marcado: encuadra en cada actualización de datos. Desmarcado: solo en la primera carga.',
    de: 'Verwenden, wenn die Karte den Dashboard-Filtern folgen soll (z. B. das Filtern einer Gemeinde zoomt auf ihre Objekte). Aktiviert: bei jeder Datenaktualisierung. Deaktiviert: nur beim ersten Laden.',
  },
  sviewerUrl: { fr: 'URL sViewer', en: 'sViewer URL', es: 'URL de sViewer', de: 'sViewer-URL' },
  sviewerUrlHelp: {
    fr: 'URL de base (ex. https://mon-serveur/sviewer/ ou /sviewer/) ou URL de partage complète : l\'étendue, le fond de carte et le thème sont alors repris. Pour ajouter des données WMS : &layers=espace:nom_de_la_donnee, ou nom@adresse_du_service_WMS pour un autre serveur ; plusieurs, séparées par des virgules (le serveur doit être autorisé par le sViewer). Vide : sViewer recherché automatiquement sur ce serveur. Le bouton d\'impression du sViewer est ajouté automatiquement (l\'export d\'image de Superset ne capture pas la carte) ; la légende s\'exporte avec son bouton ⤓.',
    en: 'Base URL (e.g. https://my-server/sviewer/ or /sviewer/) or a full share URL, which brings its extent, basemap and theme. To add WMS data: &layers=workspace:data_name, or name@WMS_service_address for another server; several, separated by commas (the server must be allowed by sViewer). Empty: sViewer is looked up automatically on this server. sViewer\'s print button is added automatically (Superset\'s image export does not capture the map); the legend exports with its ⤓ button.',
    es: 'URL base (p. ej. https://mi-servidor/sviewer/ o /sviewer/) o una URL de compartir completa, que aporta su extensión, mapa base y tema. Para añadir datos WMS: &layers=espacio:nombre_del_dato, o nombre@dirección_del_servicio_WMS para otro servidor; varios, separados por comas (el servidor debe estar autorizado por sViewer). Vacío: sViewer se busca automáticamente en este servidor. El botón de impresión de sViewer se añade automáticamente (la exportación de imagen de Superset no captura el mapa); la leyenda se exporta con su botón ⤓.',
    de: 'Basis-URL (z. B. https://mein-server/sviewer/ oder /sviewer/) oder vollständige Teilen-URL, die Ausschnitt, Grundkarte und Thema übernimmt. WMS-Daten hinzufügen: &layers=arbeitsbereich:datenname, oder name@Adresse_des_WMS-Dienstes für einen anderen Server; mehrere durch Kommas getrennt (der Server muss von sViewer zugelassen sein). Leer: sViewer wird automatisch auf diesem Server gesucht. Die Druckschaltfläche von sViewer wird automatisch hinzugefügt (der Bildexport von Superset erfasst die Karte nicht); die Legende wird mit ihrer Schaltfläche ⤓ exportiert.',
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
  emptyNoRows: {
    fr: 'La requête ne renvoie aucune ligne. Vérifiez les filtres du graphique et du tableau de bord.',
    en: 'The query returns no row. Check the chart\'s and the dashboard\'s filters.',
    es: 'La consulta no devuelve ninguna fila. Verifique los filtros del gráfico y del tablero.',
    de: 'Die Abfrage liefert keine Zeile. Prüfen Sie die Filter des Diagramms und des Dashboards.',
  },
  emptyNoColumn: {
    fr: 'Aucune colonne géométrie choisie : onglet Données, section Colonnes.',
    en: 'No geometry column chosen: Data tab, Columns section.',
    es: 'Ninguna columna de geometría elegida: pestaña Datos, sección Columnas.',
    de: 'Keine Geometriespalte gewählt: Registerkarte Daten, Abschnitt Spalten.',
  },
  emptyAllBlank: {
    fr: 'La colonne géométrie « {col} » est vide sur les {n} lignes renvoyées.',
    en: 'The geometry column "{col}" is empty on all {n} rows returned.',
    es: 'La columna de geometría «{col}» está vacía en las {n} filas devueltas.',
    de: 'Die Geometriespalte „{col}“ ist in allen {n} gelieferten Zeilen leer.',
  },
  emptyInvalid: {
    fr: 'Aucune géométrie valide dans « {col} ». Lignes ignorées : {invalid} invalides, {blank} vides.',
    en: 'No valid geometry in "{col}". Rows skipped: {invalid} invalid, {blank} empty.',
    es: 'Ninguna geometría válida en «{col}». Filas ignoradas: {invalid} no válidas, {blank} vacías.',
    de: 'Keine gültige Geometrie in „{col}“. Übersprungene Zeilen: {invalid} ungültig, {blank} leer.',
  },
  emptyHintLatLon: {
    fr: 'Les colonnes latitude et longitude doivent contenir des nombres en degrés (ex. 48.11 et -1.68).',
    en: 'The latitude and longitude columns must hold numbers in degrees (e.g. 48.11 and -1.68).',
    es: 'Las columnas latitud y longitud deben contener números en grados (p. ej. 48.11 y -1.68).',
    de: 'Die Spalten Breite und Länge müssen Zahlen in Grad enthalten (z. B. 48.11 und -1.68).',
  },
  emptyHintGeoJSON: {
    fr: 'La colonne doit contenir de la géométrie GeoJSON, par exemple ST_AsGeoJSON(geom) en PostGIS.',
    en: 'The column must hold GeoJSON geometry, for example ST_AsGeoJSON(geom) in PostGIS.',
    es: 'La columna debe contener geometría GeoJSON, por ejemplo ST_AsGeoJSON(geom) en PostGIS.',
    de: 'Die Spalte muss GeoJSON-Geometrie enthalten, zum Beispiel ST_AsGeoJSON(geom) in PostGIS.',
  },
  rowLimitHit: {
    fr: 'Limite de {n} lignes atteinte : données possiblement tronquées',
    en: 'Limit of {n} rows reached: data may be cut',
    es: 'Límite de {n} filas alcanzado: datos posiblemente truncados',
    de: 'Grenze von {n} Zeilen erreicht: Daten möglicherweise abgeschnitten',
  },

  crossFilterCol: { fr: 'Colonne de filtrage croisé', en: 'Cross-filter column', es: 'Columna de filtro cruzado', de: 'Spalte für Kreuzfilter' },
  crossFilterColHelp: {
    fr: 'Pour qu\'un clic sur la carte filtre les autres graphiques du tableau de bord (ex. cliquer sur une commune filtre les tableaux sur cette commune). 1er clic sur un objet : fiche seulement ; 2e clic sur le même objet : filtre ; nouveau clic : retire le filtre. Ne filtre que les graphiques dont le jeu de données a une colonne du même nom. Nécessite le filtrage croisé activé dans le tableau de bord.',
    en: 'Lets a click on the map filter the dashboard\'s other charts (e.g. clicking a town filters the tables on that town). 1st click on a feature: popup only; 2nd click on the same feature: filter; one more click: removes the filter. Filters only charts whose dataset has a column of the same name. Needs cross-filtering enabled on the dashboard.',
    es: 'Para que un clic en el mapa filtre los demás gráficos del tablero (p. ej. hacer clic en un municipio filtra las tablas por ese municipio). 1er clic en un objeto: solo la ficha; 2º clic en el mismo objeto: filtro; otro clic: quita el filtro. Solo filtra los gráficos cuyo conjunto de datos tiene una columna del mismo nombre. Requiere el filtro cruzado activado en el tablero.',
    de: 'Ein Klick auf die Karte filtert die anderen Diagramme des Dashboards (z. B. filtert ein Klick auf eine Gemeinde die Tabellen auf diese Gemeinde). 1. Klick auf ein Objekt: nur Popup; 2. Klick auf dasselbe Objekt: Filter; ein weiterer Klick: entfernt den Filter. Filtert nur Diagramme, deren Datensatz eine gleichnamige Spalte hat. Erfordert aktivierte Kreuzfilter im Dashboard.',
  },
  crossFilterActive: { fr: 'Filtré : {col} = {value}', en: 'Filtered: {col} = {value}', es: 'Filtrado: {col} = {value}', de: 'Gefiltert: {col} = {value}' },
  crossFilterClear: { fr: 'Retirer le filtre', en: 'Remove the filter', es: 'Quitar el filtro', de: 'Filter entfernen' },
  crossFilterHintSet: {
    fr: 'Cliquer à nouveau sur l\'objet pour filtrer le tableau de bord : {col} = {value}',
    en: 'Click the feature again to filter the dashboard: {col} = {value}',
    es: 'Haga clic de nuevo en el objeto para filtrar el panel: {col} = {value}',
    de: 'Erneut auf das Objekt klicken, um das Dashboard zu filtern: {col} = {value}',
  },
  crossFilterHintClear: {
    fr: 'Cliquer à nouveau sur l\'objet pour retirer le filtre {col} = {value}',
    en: 'Click the feature again to remove the filter {col} = {value}',
    es: 'Haga clic de nuevo en el objeto para quitar el filtro {col} = {value}',
    de: 'Erneut auf das Objekt klicken, um den Filter {col} = {value} zu entfernen',
  },
  zoomCol: { fr: 'Colonne de zoom', en: 'Zoom column', es: 'Columna de zoom', de: 'Zoomspalte' },
  zoomColHelp: {
    fr: 'Si de grands objets (ex. bassins versants) empêchent de cadrer sur les objets principaux : seules les lignes où cette colonne vaut vrai (true, 1, oui…) servent au cadrage. Si aucune ligne ne vaut vrai, le cadrage porte sur tous les objets. Vide : tous les objets.',
    en: 'When large features (e.g. catchments) prevent framing the main ones: only rows where this column is true (true, 1, yes…) are used to frame the map. If no row is true, all features are framed. Empty: all features.',
    es: 'Si objetos grandes (p. ej. cuencas) impiden encuadrar los objetos principales: solo las filas donde esta columna es verdadera (true, 1, sí…) sirven para encuadrar. Si ninguna fila es verdadera, se encuadran todos los objetos. Vacío: todos los objetos.',
    de: 'Wenn große Objekte (z. B. Einzugsgebiete) das Einpassen auf die Hauptobjekte verhindern: Nur Zeilen, in denen diese Spalte wahr ist (true, 1, ja…), bestimmen den Kartenausschnitt. Ist keine Zeile wahr, werden alle Objekte eingepasst. Leer: alle Objekte.',
  },
  fillMode: { fr: 'Remplissage', en: 'Fill', es: 'Relleno', de: 'Füllung' },
  fillModeHelp: {
    fr: 'Pour les polygones seulement. Contour seul : pour de grandes zones qui en recouvrent d\'autres, afin de voir ce qu\'il y a dessous ; la fiche s\'ouvre en cliquant sur le contour. Contour seul pour certains groupes : les groupes listés sont en contour seul, les autres restent remplis (nécessite la « Colonne de groupe »).',
    en: 'Polygons only. Outline only: for large zones covering others, to see what lies below; the popup opens by clicking the outline. Outline only for some groups: the listed groups are outlined, the others stay filled (needs the "Group column").',
    es: 'Solo polígonos. Solo contorno: para grandes zonas que cubren otras, para ver lo que hay debajo; la ficha se abre al hacer clic en el contorno. Solo contorno para algunos grupos: los grupos listados en contorno, los demás rellenos (requiere la «Columna de grupo»).',
    de: 'Nur für Polygone. Nur Umriss: für große Zonen, die andere überdecken, um zu sehen, was darunter liegt; das Popup öffnet sich per Klick auf den Umriss. Nur Umriss für bestimmte Gruppen: die aufgeführten Gruppen als Umriss, die anderen gefüllt (erfordert die „Gruppenspalte“).',
  },
  fillModeFill: { fr: 'Rempli', en: 'Filled', es: 'Relleno', de: 'Gefüllt' },
  fillModeOutline: { fr: 'Contour seul', en: 'Outline only', es: 'Solo contorno', de: 'Nur Umriss' },
  fillModeGroups: {
    fr: 'Contour seul pour certains groupes',
    en: 'Outline only for some groups',
    es: 'Solo contorno para algunos grupos',
    de: 'Nur Umriss für bestimmte Gruppen',
  },
  groupOutline: { fr: 'Groupes en contour seul', en: 'Groups in outline only', es: 'Grupos solo en contorno', de: 'Gruppen nur als Umriss' },
  groupOutlineHelp: {
    fr: 'Valeurs de la « Colonne de groupe » dont les polygones sont en contour seul, séparées par « ; » ou « , ». Les autres groupes restent remplis.',
    en: 'Values of the "Group column" whose polygons are drawn in outline only, separated by ";" or ",". The other groups stay filled.',
    es: 'Valores de la «Columna de grupo» cuyos polígonos se dibujan solo en contorno, separados por «;» o «,». Los demás grupos siguen rellenos.',
    de: 'Werte der „Gruppenspalte“, deren Polygone nur als Umriss gezeichnet werden, durch „;“ oder „,“ getrennt. Die anderen Gruppen bleiben gefüllt.',
  },
  showMapLabels: { fr: 'Afficher les libellés', en: 'Show labels', es: 'Mostrar etiquetas', de: 'Beschriftungen anzeigen' },
  showMapLabelsHelp: {
    fr: 'Décoché : aucun texte à côté des entités, sans effacer le modèle de libellé. La fiche au clic n\'est pas affectée.',
    en: 'Unchecked: no text next to the features, without clearing the label template. The popup is not affected.',
    es: 'Desmarcado: ningún texto junto a los objetos, sin borrar la plantilla de etiqueta. La ficha al hacer clic no se ve afectada.',
    de: 'Deaktiviert: kein Text neben den Objekten, ohne die Beschriftungsvorlage zu löschen. Das Popup ist nicht betroffen.',
  },

  // --- Legend ---
  showLegend: { fr: 'Afficher la légende', en: 'Show legend', es: 'Mostrar leyenda', de: 'Legende anzeigen' },
  showLegendHelp: {
    fr: 'Légende en bas à gauche de la carte, pour les modes de couleur « Par catégorie » et « Dégradé ».',
    en: 'Legend at the bottom left of the map, for the "By category" and "Gradient" colour modes.',
    es: 'Leyenda abajo a la izquierda del mapa, para los modos de color «Por categoría» y «Degradado».',
    de: 'Legende unten links auf der Karte, für die Farbmodi „Nach Kategorie“ und „Verlauf“.',
  },
  legendToggle: { fr: 'Cases à cocher', en: 'Check boxes', es: 'Casillas', de: 'Kontrollkästchen' },
  legendToggleHelp: {
    fr: 'Pour laisser l\'utilisateur masquer ou afficher chaque catégorie sur la carte. Coché : une case par catégorie. Décoché : légende simple. Sans effet si « Afficher la légende » est décoché.',
    en: 'Lets the viewer hide or show each category on the map. Checked: one box per category. Unchecked: plain legend. No effect when "Show legend" is unchecked.',
    es: 'Permite al usuario ocultar o mostrar cada categoría en el mapa. Marcado: una casilla por categoría. Desmarcado: leyenda simple. Sin efecto si «Mostrar leyenda» está desmarcado.',
    de: 'Lässt den Betrachter jede Kategorie auf der Karte aus- oder einblenden. Aktiviert: ein Kästchen pro Kategorie. Deaktiviert: einfache Legende. Ohne Wirkung, wenn „Legende anzeigen“ deaktiviert ist.',
  },
  legendTitle: { fr: 'Titre de la légende', en: 'Legend title', es: 'Título de la leyenda', de: 'Legendentitel' },
  legendTitleHelp: {
    fr: 'Si le nom de la colonne n\'est pas parlant (ex. « Type de zone » au lieu de « type_zone »). Vide : nom de la colonne.',
    en: 'When the column name is not telling (e.g. "Zone type" instead of "zone_type"). Empty: the column name.',
    es: 'Si el nombre de la columna no es claro (p. ej. «Tipo de zona» en lugar de «tipo_zona»). Vacío: nombre de la columna.',
    de: 'Wenn der Spaltenname nicht aussagekräftig ist (z. B. „Zonentyp“ statt „zonen_typ“). Leer: Spaltenname.',
  },
  legendGroupCol: { fr: 'Colonne de groupe', en: 'Group column', es: 'Columna de grupo', de: 'Gruppenspalte' },
  legendGroupColHelp: {
    fr: 'Si vos objets se répartissent en grandes familles (ex. Zonages, Parcelles, Sites), chacune regroupant plusieurs catégories. Légende : un titre repliable par groupe, avec une case pour masquer tout le groupe ; chaque catégorie a sa propre couleur. Ordre des groupes : section Légende. Vide : légende simple.',
    en: 'When your features fall into broad families (e.g. Zonings, Parcels, Sites), each holding several categories. Legend: a foldable heading per group, with a box to hide the whole group; every category gets its own colour. Group order: Legend section. Empty: plain legend.',
    es: 'Si sus objetos se reparten en grandes familias (p. ej. Zonificaciones, Parcelas, Sitios), cada una con varias categorías. Leyenda: un título plegable por grupo, con una casilla para ocultar todo el grupo; cada categoría tiene su propio color. Orden de los grupos: sección Leyenda. Vacío: leyenda simple.',
    de: 'Wenn sich Ihre Objekte in große Familien aufteilen (z. B. Zonierungen, Flurstücke, Standorte), die jeweils mehrere Kategorien umfassen. Legende: eine einklappbare Überschrift pro Gruppe, mit einem Kästchen zum Ausblenden der ganzen Gruppe; jede Kategorie erhält ihre eigene Farbe. Gruppenreihenfolge: Abschnitt Legende. Leer: einfache Legende.',
  },
  legendGroupOrder: { fr: 'Ordre des groupes', en: 'Group order', es: 'Orden de los grupos', de: 'Gruppenreihenfolge' },
  legendGroupOrderHelp: {
    fr: 'Pour mettre certains groupes en tête de légende (groupes de la « Colonne de groupe »). Noms séparés par « ; » ou « , ». Les groupes non cités suivent, dans l\'ordre d\'apparition dans les données. Vide : ordre d\'apparition.',
    en: 'Puts some groups first in the legend (groups of the "Group column"). Names separated by ";" or ",". Groups not listed follow, in order of appearance in the data. Empty: order of appearance.',
    es: 'Para poner ciertos grupos al principio de la leyenda (grupos de la «Columna de grupo»). Nombres separados por «;» o «,». Los grupos no citados siguen, en orden de aparición en los datos. Vacío: orden de aparición.',
    de: 'Stellt bestimmte Gruppen an den Anfang der Legende (Gruppen der „Gruppenspalte“). Namen durch „;“ oder „,“ getrennt. Nicht genannte Gruppen folgen in der Reihenfolge ihres Auftretens in den Daten. Leer: Reihenfolge des Auftretens.',
  },
  legendGroupOrderPlaceholder: { fr: 'Commune; Parcelle', en: 'Town; Parcel', es: 'Municipio; Parcela', de: 'Gemeinde; Flurstück' },
  legendHiddenCats: { fr: 'Masquées à l\'ouverture', en: 'Hidden at open', es: 'Ocultas al abrir', de: 'Beim Öffnen ausgeblendet' },
  legendHiddenCatsHelp: {
    fr: 'Si certaines catégories encombrent la carte au premier affichage. Cases décochées à l\'ouverture, l\'utilisateur peut les recocher. Noms de catégories ou de groupes, séparés par « ; » ou « , ». Sans effet si « Afficher la légende » ou « Cases à cocher » est décoché.',
    en: 'When some categories clutter the map at first display. Their boxes start unchecked; the viewer can check them again. Category or group names, separated by ";" or ",". No effect when "Show legend" or "Check boxes" is unchecked.',
    es: 'Si ciertas categorías sobrecargan el mapa al abrirlo. Casillas desmarcadas al abrir; el usuario puede volver a marcarlas. Nombres de categorías o de grupos, separados por «;» o «,». Sin efecto si «Mostrar leyenda» o «Casillas» está desmarcado.',
    de: 'Wenn manche Kategorien die Karte beim ersten Anzeigen überladen. Ihre Kästchen sind beim Öffnen deaktiviert; der Betrachter kann sie wieder aktivieren. Kategorie- oder Gruppennamen, durch „;“ oder „,“ getrennt. Ohne Wirkung, wenn „Legende anzeigen“ oder „Kontrollkästchen“ deaktiviert ist.',
  },
  legendMoveUp: {
    fr: 'Monter {name} (dessiné au-dessus)',
    en: 'Move {name} up (drawn above)',
    es: 'Subir {name} (dibujado encima)',
    de: '{name} nach oben (darüber gezeichnet)',
  },
  legendMoveDown: {
    fr: 'Descendre {name} (dessiné en dessous)',
    en: 'Move {name} down (drawn below)',
    es: 'Bajar {name} (dibujado debajo)',
    de: '{name} nach unten (darunter gezeichnet)',
  },
  legendMoved: {
    fr: '{name} : position {pos} sur {n}',
    en: '{name}: position {pos} of {n}',
    es: '{name}: posición {pos} de {n}',
    de: '{name}: Position {pos} von {n}',
  },
  legendOrderHelp: {
    fr: 'Glisser (ou ▲ ▼) pour changer l\'ordre d\'affichage sur la carte : en haut de la légende = au-dessus. Entre objets du même type seulement : sViewer dessine les points au-dessus des lignes, et les lignes au-dessus des polygones.',
    en: 'Drag (or ▲ ▼) to change the drawing order on the map: top of the legend = above. Only between features of the same type: sViewer draws points above lines, and lines above polygons.',
    es: 'Arrastrar (o ▲ ▼) para cambiar el orden de dibujo en el mapa: arriba en la leyenda = encima. Solo entre objetos del mismo tipo: sViewer dibuja los puntos encima de las líneas, y las líneas encima de los polígonos.',
    de: 'Ziehen (oder ▲ ▼), um die Zeichenreihenfolge auf der Karte zu ändern: oben in der Legende = darüber. Nur zwischen Objekten desselben Typs: sViewer zeichnet Punkte über Linien und Linien über Polygone.',
  },
  legendOrderReset: { fr: 'Ordre auto', en: 'Auto order', es: 'Orden auto', de: 'Auto-Reihenfolge' },
  legendDownload: {
    fr: 'Télécharger la légende (PNG)',
    en: 'Download the legend (PNG)',
    es: 'Descargar la leyenda (PNG)',
    de: 'Legende herunterladen (PNG)',
  },
  legendDownloadHelp: {
    fr: 'Télécharger la légende en image (PNG), telle qu\'affichée : à joindre à l\'impression de la carte, qui ne contient pas la légende',
    en: 'Download the legend as an image (PNG), as displayed: attach it to the printed map, which does not include the legend',
    es: 'Descargar la leyenda como imagen (PNG), tal como se muestra: para adjuntar a la impresión del mapa, que no incluye la leyenda',
    de: 'Legende als Bild (PNG) herunterladen, wie angezeigt: dem Kartenausdruck beilegen, der die Legende nicht enthält',
  },
  legendFilePrefix: { fr: 'légende', en: 'legend', es: 'leyenda', de: 'Legende' },
  legendNoGroup: { fr: '(sans groupe)', en: '(no group)', es: '(sin grupo)', de: '(ohne Gruppe)' },
  legendGroupFold: {
    fr: 'Catégories du groupe {group}',
    en: 'Categories of group {group}',
    es: 'Categorías del grupo {group}',
    de: 'Kategorien der Gruppe {group}',
  },
  legendOthers: { fr: 'Autres ({n})', en: 'Others ({n})', es: 'Otros ({n})', de: 'Andere ({n})' },
  legendRange: { fr: 'De {min} à {max}', en: 'From {min} to {max}', es: 'De {min} a {max}', de: 'Von {min} bis {max}' },
  legendLastVisible: {
    fr: 'Au moins une catégorie reste affichée',
    en: 'At least one category stays shown',
    es: 'Al menos una categoría permanece visible',
    de: 'Mindestens eine Kategorie bleibt sichtbar',
  },
  iframeTitle: {
    fr: 'Carte sViewer',
    en: 'sViewer map',
    es: 'Mapa sViewer',
    de: 'sViewer-Karte',
  },
});

export type MessageKey = keyof typeof MESSAGES;
