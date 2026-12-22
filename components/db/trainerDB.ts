import { db } from "./initDB";
import {
  TrainerErrorInput,
  TrainerErrorRecord,
  TrainerLanguage,
  TrainerProgressRecord,
  TrainerSessionContent,
  TrainerSessionFull,
  TrainerSessionSummary,
} from "../trainer/trainerTypes";

// ---------------------------------------------
// Sessions CRUD
// ---------------------------------------------

export function createTrainerSession(content: TrainerSessionContent): number {
  const result = db.runSync(
    `INSERT INTO trainer_sessions (targetLang, nativeLang, topic, content)
     VALUES (?, ?, ?, ?);`,
    [
      content.targetLang,
      content.nativeLang,
      content.topic,
      JSON.stringify(content),
    ],
  );
  return result.lastInsertRowId;
}

export function getTrainerSessions(): TrainerSessionSummary[] {
  return db.getAllSync<TrainerSessionSummary>(
    `SELECT id, targetLang, nativeLang, topic, lastScore, lastTotal, createdAt
     FROM trainer_sessions
     ORDER BY id DESC;`,
  );
}

export function getTrainerSessionById(
  sessionId: number,
): TrainerSessionFull | null {
  const row = db.getFirstSync<TrainerSessionSummary & { content: string }>(
    "SELECT * FROM trainer_sessions WHERE id = ?;",
    [sessionId],
  );
  if (!row) return null;

  try {
    const { content, ...summary } = row;
    return {
      ...summary,
      content: JSON.parse(content) as TrainerSessionContent,
    };
  } catch {
    return null;
  }
}

export function deleteTrainerSession(sessionId: number): void {
  db.runSync("DELETE FROM trainer_sessions WHERE id = ?;", [sessionId]);
}

// ---------------------------------------------
// Recurring errors CRUD (per target language)
// ---------------------------------------------

export function recordTrainerErrors(
  targetLang: TrainerLanguage,
  errors: TrainerErrorInput[],
  sessionId: number,
): void {
  if (errors.length === 0) return;

  db.withTransactionSync(() => {
    for (const err of errors) {
      const errorKey = `${err.question}|${err.solution}`;
      db.runSync(
        `INSERT INTO trainer_errors (
           targetLang, errorKey, question, solution, rule, section, count, lastSessionId, updatedAt
         )
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, datetime('now'))
         ON CONFLICT(targetLang, errorKey) DO UPDATE SET
           count = CASE
             WHEN trainer_errors.lastSessionId = excluded.lastSessionId
               THEN trainer_errors.count
             ELSE trainer_errors.count + 1
           END,
           lastSessionId = excluded.lastSessionId,
           rule = CASE WHEN excluded.rule != '' THEN excluded.rule ELSE trainer_errors.rule END,
           section = CASE WHEN excluded.section != '' THEN excluded.section ELSE trainer_errors.section END,
           updatedAt = datetime('now');`,
        [
          targetLang,
          errorKey,
          err.question,
          err.solution,
          err.rule ?? "",
          err.section ?? "",
          sessionId,
        ],
      );
    }
  });
}

export function getTopTrainerErrors(
  targetLang: TrainerLanguage,
  limit = 10,
): TrainerErrorRecord[] {
  return db.getAllSync<TrainerErrorRecord>(
    `SELECT * FROM trainer_errors
     WHERE targetLang = ?
     ORDER BY count DESC, updatedAt DESC
     LIMIT ?;`,
    [targetLang, limit],
  );
}

// ---------------------------------------------
// Progress history CRUD (per target language)
// ---------------------------------------------

export function recordTrainerProgress(
  sessionId: number,
  targetLang: TrainerLanguage,
  topic: string,
  score: number,
  total: number,
): void {
  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE trainer_sessions
       SET lastScore = ?, lastTotal = ?
       WHERE id = ?;`,
      [score, total, sessionId],
    );

    const existing = db.getFirstSync<{ id: number }>(
      "SELECT id FROM trainer_progress WHERE sessionId = ?;",
      [sessionId],
    );

    if (existing) {
      db.runSync(
        `UPDATE trainer_progress
         SET score = ?, total = ?, completedAt = datetime('now')
         WHERE id = ?;`,
        [score, total, existing.id],
      );
    } else {
      db.runSync(
        `INSERT INTO trainer_progress (sessionId, targetLang, topic, score, total)
         VALUES (?, ?, ?, ?, ?);`,
        [sessionId, targetLang, topic, score, total],
      );
    }
  });
}

export function getTrainerProgress(
  targetLang: TrainerLanguage,
  limit = 10,
): TrainerProgressRecord[] {
  return db.getAllSync<TrainerProgressRecord>(
    `SELECT * FROM trainer_progress
     WHERE targetLang = ?
     ORDER BY id DESC
     LIMIT ?;`,
    [targetLang, limit],
  );
}

export function getLastTrainerProgress(
  targetLang: TrainerLanguage,
): TrainerProgressRecord | null {
  return db.getFirstSync<TrainerProgressRecord>(
    `SELECT * FROM trainer_progress
     WHERE targetLang = ?
     ORDER BY id DESC
     LIMIT 1;`,
    [targetLang],
  );
}

export function clearTrainerHistory(targetLang: TrainerLanguage): void {
  db.withTransactionSync(() => {
    db.runSync("DELETE FROM trainer_errors WHERE targetLang = ?;", [
      targetLang,
    ]);
    db.runSync("DELETE FROM trainer_progress WHERE targetLang = ?;", [
      targetLang,
    ]);
  });
}
