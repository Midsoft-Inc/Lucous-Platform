/** A game lesson counts as complete once the learner scores at least this percentage. */
export const GAME_PASS_PERCENT = 60;

/** Message a sandboxed game posts to the player: window.parent.postMessage(msg, "*"). */
export type LucousScoreMessage = { type: "LUCOUS_SCORE"; score: number; maxScore: number };
