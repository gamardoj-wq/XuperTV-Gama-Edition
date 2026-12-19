-- Esquema PostgreSQL para temas estacionales y catálogo dinámico.
-- Compatible con MySQL salvo jsonb/timestamptz/arrays (ver README).

CREATE TABLE IF NOT EXISTS themes (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  enabled       boolean NOT NULL DEFAULT true,
  active_from   timestamptz NOT NULL,
  active_until  timestamptz NOT NULL,
  colors        jsonb NOT NULL DEFAULT '{}'::jsonb,
  assets        jsonb NOT NULL DEFAULT '{}'::jsonb,
  animation     jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS catalog_items (
  id            text PRIMARY KEY,
  title         text NOT NULL,
  poster        text,
  backdrop      text,
  year          integer,
  rating        numeric(3, 1),
  category      text NOT NULL,
  type          text NOT NULL CHECK (type IN ('movie', 'series', 'anime', 'kids', 'live')),
  seasons       integer NOT NULL DEFAULT 0,
  episodes      integer NOT NULL DEFAULT 0,
  badge         text,
  tags          text[] NOT NULL DEFAULT '{}',
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS catalog_rails (
  id            text PRIMARY KEY,
  title         text NOT NULL,
  card_type     text NOT NULL CHECK (card_type IN ('hero', 'poster_vertical', 'backdrop_horizontal')),
  sort_order    integer NOT NULL DEFAULT 0,
  is_seasonal   boolean NOT NULL DEFAULT false,
  priority      integer NOT NULL DEFAULT 100,
  active_from   timestamptz,
  active_until  timestamptz,
  badge         text
);

CREATE TABLE IF NOT EXISTS catalog_rail_items (
  rail_id       text NOT NULL REFERENCES catalog_rails(id) ON DELETE CASCADE,
  item_id       text NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
  position      integer NOT NULL DEFAULT 0,
  PRIMARY KEY (rail_id, item_id)
);

-- La URL de reproducción NO se guarda en el catálogo: se resuelve al pulsar.
CREATE TABLE IF NOT EXISTS playback_sources (
  item_id       text PRIMARY KEY REFERENCES catalog_items(id) ON DELETE CASCADE,
  protocol      text NOT NULL CHECK (protocol IN ('hls', 'dash', 'mp4', 'ts')),
  url           text NOT NULL,
  headers       jsonb NOT NULL DEFAULT '{}'::jsonb,
  audio_tracks  jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtitles     jsonb NOT NULL DEFAULT '[]'::jsonb,
  ttl_seconds   integer NOT NULL DEFAULT 300,
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS catalog_items_category_idx ON catalog_items (category);
CREATE INDEX IF NOT EXISTS catalog_rails_active_idx ON catalog_rails (is_seasonal, active_from, active_until);
