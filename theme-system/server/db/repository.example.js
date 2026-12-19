"use strict";

/*
 * Repositorio PostgreSQL de ejemplo.
 * Instala: npm install pg
 * Uso:
 *   const { Pool } = require("pg");
 *   const repo = createPostgresRepository(new Pool({ connectionString: process.env.DATABASE_URL }));
 *   const theme = await repo.getActiveTheme(new Date());
 *   const home = await repo.getHome(new Date(), theme.id);
 */

function createPostgresRepository(pool) {
  return {
    async getActiveTheme(now, overrideId) {
      if (overrideId) {
        const forced = await pool.query("SELECT * FROM themes WHERE id = $1 AND enabled", [overrideId]);
        if (forced.rows[0]) return forced.rows[0];
      }
      const result = await pool.query(
        `SELECT * FROM themes
         WHERE enabled AND id <> 'default' AND $1 BETWEEN active_from AND active_until
         ORDER BY active_from DESC LIMIT 1`,
        [now]
      );
      if (result.rows[0]) return result.rows[0];
      const fallback = await pool.query("SELECT * FROM themes WHERE id = 'default' LIMIT 1");
      return fallback.rows[0] || null;
    },

    async getHome(now, themeId) {
      const categories = await pool.query(
        `SELECT r.*, COALESCE(json_agg(i.* ORDER BY ri.position) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
         FROM catalog_rails r
         LEFT JOIN catalog_rail_items ri ON ri.rail_id = r.id
         LEFT JOIN catalog_items i ON i.id = ri.item_id
         WHERE r.is_seasonal = false
         GROUP BY r.id
         ORDER BY r.sort_order`
      );
      const seasonal = await pool.query(
        `SELECT r.*, COALESCE(json_agg(i.* ORDER BY ri.position) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
         FROM catalog_rails r
         LEFT JOIN catalog_rail_items ri ON ri.rail_id = r.id
         LEFT JOIN catalog_items i ON i.id = ri.item_id
         WHERE r.is_seasonal = true AND $1 BETWEEN r.active_from AND r.active_until
         GROUP BY r.id
         ORDER BY r.priority`,
        [now]
      );
      return { themeId, categories: categories.rows, seasonalRails: seasonal.rows };
    },

    async getPlayback(itemId) {
      const result = await pool.query("SELECT * FROM playback_sources WHERE item_id = $1", [itemId]);
      const row = result.rows[0];
      if (!row) return null;
      return {
        id: row.item_id,
        protocol: row.protocol,
        url: row.url,
        headers: row.headers,
        audioTracks: row.audio_tracks,
        subtitles: row.subtitles,
        expiresAt: new Date(Date.now() + row.ttl_seconds * 1000).toISOString()
      };
    }
  };
}

module.exports = { createPostgresRepository };
