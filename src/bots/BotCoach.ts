import type { GameAction, GameContext, GameState, BotMove } from '../game/core/types';
import { Coach } from '../game/analysis/coach';
import { BotProfile, BALANCED_PROFILE } from './profiles/BotProfile';
import { MoveScorer } from './logic/MoveScorer';
import { OptimalMoveFilter } from './logic/OptimalMoveFilter';
import {
    applySearchRanking,
    executeBotCoachSearch,
    formatRecommendationExplanation,
    type BotCoachConfig,
    type BotCoachRecommendation,
} from './logic/BotCoachSearch';

export type { BotMove, BotCoachConfig, BotCoachRecommendation };

export class BotCoach {
    private readonly G: GameState;
    private readonly filter: OptimalMoveFilter;
    private readonly config: BotCoachConfig;

    constructor(
        G: GameState,
        coach: Coach,
        profile: BotProfile = BALANCED_PROFILE,
        config: BotCoachConfig = {},
        randomFn?: () => number
    ) {
        this.G = G;
        this.config = config;
        const scorer = new MoveScorer();
        this.filter = new OptimalMoveFilter(G, coach, profile, scorer, randomFn);
    }

    /**
     * Generates a framework-neutral recommendation and search diagnostics via Catan-owned MCTS.
     */
    public getRecommendation(
        playerID: string,
        ctx: GameContext,
        configOverride: Partial<BotCoachConfig> = {}
    ): BotCoachRecommendation {
        const mergedConfig: BotCoachConfig = { ...this.config, ...configOverride };
        const result = executeBotCoachSearch(this.G, playerID, ctx, mergedConfig);

        return {
            action: result.action,
            explanation: formatRecommendationExplanation(result),
            result,
        };
    }

    /**
     * Filters and sorts available moves to find the optimal candidates.
     * Preserves fast heuristic ranking by default and optionally refines ordering using Catan MCTS
     * when `config.useSearchRanking` is enabled.
     */
    public filterOptimalMoves(allMoves: GameAction[], playerID: string, ctx: GameContext): GameAction[] {
        const filtered = this.filter.filterOptimalMoves(allMoves, playerID, ctx);
        if (!filtered || filtered.length === 0) {
            return [];
        }

        if (!this.config.useSearchRanking) {
            return filtered;
        }

        const searchResult = executeBotCoachSearch(this.G, playerID, ctx, this.config);
        return applySearchRanking(filtered, searchResult.candidates);
    }
}
