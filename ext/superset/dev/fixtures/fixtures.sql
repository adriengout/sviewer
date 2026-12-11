-- Edge-case datasets for the sViewer Superset plugin. Dev/test only.
-- Deterministic (no random()): same rows on every load. Idempotent: drops and
-- recreates schema `sviewer`. Area: around Rennes (EPSG:4326).
--
-- Every table has: id, geom (PostGIS), geojson (ST_AsGeoJSON text, what the
-- plugin's "GeoJSON column" mode reads); point tables also have lat / lon.

CREATE EXTENSION IF NOT EXISTS postgis;
DROP SCHEMA IF EXISTS sviewer CASCADE;
CREATE SCHEMA sviewer;
SET search_path = sviewer, public;

-- 1. Co-located points: 5 sites x 4 rows on the exact same coordinates.
--    Checks rows are not merged and stacked points stay reachable.
CREATE TABLE pts_colocated AS
SELECT row_number() OVER () AS id,
       'site ' || s AS site,
       (ARRAY['A', 'B', 'C', 'D'])[r] AS category,
       (s * 10 + r)::numeric AS value,
       ST_SetSRID(ST_MakePoint(-1.70 + s * 0.02, 48.10 + s * 0.01), 4326) AS geom
FROM generate_series(1, 5) AS s, generate_series(1, 4) AS r;

-- 2. Large polygon over small ones: 1 zone containing 6 parcels.
--    Checks draw order (parcels must stay clickable above the zone).
CREATE TABLE poly_nested AS
SELECT 1 AS id, 'zone' AS kind, 'Zone' AS name, 100::numeric AS value,
       ST_MakeEnvelope(-1.75, 48.05, -1.60, 48.15, 4326) AS geom
UNION ALL
SELECT 1 + i, 'parcel', 'Parcel ' || i, (i * 7)::numeric,
       ST_MakeEnvelope(-1.74 + (i - 1) * 0.022, 48.09,
                       -1.73 + (i - 1) * 0.022, 48.10, 4326)
FROM generate_series(1, 6) AS i;

-- 3. Lines: 10 parallel-ish routes.
CREATE TABLE lines AS
SELECT i AS id, 'route ' || i AS name,
       (ARRAY['road', 'rail', 'river'])[1 + i % 3] AS category,
       (i * 1.5)::numeric AS value,
       ST_SetSRID(ST_MakeLine(ARRAY[
           ST_MakePoint(-1.80, 48.00 + i * 0.01),
           ST_MakePoint(-1.70, 48.02 + i * 0.01),
           ST_MakePoint(-1.60, 48.00 + i * 0.012)]), 4326) AS geom
FROM generate_series(1, 10) AS i;

-- 4. More than 12 categories: 18 categories, 2 points each.
--    Checks palette wrap / legend length.
CREATE TABLE cats_many AS
SELECT row_number() OVER () AS id,
       'cat ' || lpad(c::text, 2, '0') AS category,
       (c * 3 + k)::numeric AS value,
       ST_SetSRID(ST_MakePoint(-1.78 + c * 0.01, 48.20 + k * 0.01), 4326) AS geom
FROM generate_series(1, 18) AS c, generate_series(0, 1) AS k;

-- 5. NULL and empty values in category, label and numeric columns.
CREATE TABLE nulls AS
SELECT i AS id,
       CASE i % 4 WHEN 0 THEN NULL WHEN 1 THEN '' WHEN 2 THEN 'X' ELSE 'Y' END AS category,
       CASE WHEN i % 3 = 0 THEN NULL ELSE 'label ' || i END AS label,
       CASE WHEN i % 5 = 0 THEN NULL ELSE (i * 2)::numeric END AS value,
       ST_SetSRID(ST_MakePoint(-1.65 + i * 0.008, 48.25), 4326) AS geom
FROM generate_series(1, 12) AS i;

-- 6. Numeric column with outliers: 48 values in 10..57, then 2 extremes.
--    Checks Jenks / quantile classes and color ramp.
CREATE TABLE outliers AS
SELECT i AS id, 'p' || i AS name,
       CASE i WHEN 49 THEN 5000 WHEN 50 THEN -800 ELSE 9 + i END::numeric AS value,
       ST_SetSRID(ST_MakePoint(-1.70 + (i % 10) * 0.01, 48.30 + (i / 10) * 0.01), 4326) AS geom
FROM generate_series(1, 50) AS i;

-- 7. More than 2 000 rows: 5 000-point grid. Checks row limit + banner.
CREATE TABLE big AS
SELECT row_number() OVER () AS id,
       'c' || (x % 5) AS category,
       (x * y % 97)::numeric AS value,
       ST_SetSRID(ST_MakePoint(-1.90 + x * 0.004, 47.95 + y * 0.004), 4326) AS geom
FROM generate_series(0, 99) AS x, generate_series(0, 49) AS y;

-- Derived columns the plugin reads.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['pts_colocated', 'poly_nested', 'lines', 'cats_many',
                           'nulls', 'outliers', 'big'] LOOP
    EXECUTE format('ALTER TABLE %I ADD PRIMARY KEY (id)', t);
    EXECUTE format('ALTER TABLE %I ADD COLUMN geojson text', t);
    EXECUTE format('UPDATE %I SET geojson = ST_AsGeoJSON(geom, 6)', t);
    IF t NOT IN ('poly_nested', 'lines') THEN
      EXECUTE format('ALTER TABLE %I ADD COLUMN lat double precision,'
                     ' ADD COLUMN lon double precision', t);
      EXECUTE format('UPDATE %I SET lat = ST_Y(geom), lon = ST_X(geom)', t);
    END IF;
  END LOOP;
END $$;
