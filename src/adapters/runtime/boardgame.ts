/**
 * Dependency gateway for boardgame.io APIs still required by runtime composition
 * and AI implementations. Application modules must not import the package directly.
 */
export { Bot } from 'boardgame.io/ai';
export { Client } from 'boardgame.io/client';
export { Local } from 'boardgame.io/multiplayer';
// Remaining runtime compatibility types until #470 replaces boardgame.io.
export type { Game, Ctx } from 'boardgame.io';
