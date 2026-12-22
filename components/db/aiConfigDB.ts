import { db } from "./initDB";

// Known feature blocks that store AI prompt presets (open for future blocks)
export type AiBlock = "deck" | "book" | (string & {});

type AiConfigRow = {
  block: string;
  config: string;
  updatedAt: string;
};

/**
 * Loads the saved AI configuration for a given block, merged with defaults
 * so new fields introduced in future versions always have safe fallback values.
 */
export function getAiConfig<T extends Record<string, unknown>>(
  block: AiBlock,
  defaults: T,
): T {
  const row = db.getFirstSync<AiConfigRow>(
    "SELECT block, config, updatedAt FROM ai_configs WHERE block = ?;",
    [block],
  );

  if (!row) return { ...defaults };

  try {
    const parsed = JSON.parse(row.config) as Partial<T>;
    return { ...defaults, ...parsed };
  } catch {
    return { ...defaults };
  }
}

/**
 * Saves (inserts or updates) the AI configuration for a given block.
 */
export function saveAiConfig<T extends Record<string, unknown>>(
  block: AiBlock,
  config: T,
): void {
  db.runSync(
    `INSERT INTO ai_configs (block, config, updatedAt)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(block) DO UPDATE SET
       config = excluded.config,
       updatedAt = datetime('now');`,
    [block, JSON.stringify(config)],
  );
}

/**
 * Deletes the saved AI configuration for a given block.
 */
export function deleteAiConfig(block: AiBlock): void {
  db.runSync("DELETE FROM ai_configs WHERE block = ?;", [block]);
}
