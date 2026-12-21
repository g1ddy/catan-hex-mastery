import type { BotMove, GameContext, GameState } from '../game/core/types';

export interface BotDecisionMetadata {
    readonly message?: string;
    readonly iterations?: number;
    readonly rootVisits?: number;
}

export interface BotDecision {
    readonly action: BotMove;
    readonly metadata?: BotDecisionMetadata;
}

export interface BotTurnInput {
    readonly G: GameState;
    readonly ctx: GameContext;
    readonly playerID: string;
}

export interface BotConfig {
    readonly seed?: string | number;
}

/**
 * Framework-neutral contract implemented by all Catan bots (heuristic, MCTS, and random).
 * Bots operate strictly on Catan-owned GameState/GameContext and return domain BotMove commands.
 */
export interface CatanPlayerBot {
    readonly name: string;
    chooseMove(input: BotTurnInput): BotDecision | null | Promise<BotDecision | null>;
}

export type CatanBotFactory = (config?: BotConfig) => CatanPlayerBot;
