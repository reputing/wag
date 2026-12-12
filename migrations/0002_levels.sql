CREATE TABLE IF NOT EXISTS levels (
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  voice INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (guild_id, user_id)
);
CREATE INDEX IF NOT EXISTS levels_by_xp ON levels (guild_id, xp DESC);
CREATE INDEX IF NOT EXISTS levels_by_voice ON levels (guild_id, voice DESC);
