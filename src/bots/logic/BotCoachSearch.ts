import type { GameAction, GameContext, GameState } from '../../game/core/types';
import {
    CatanEvaluator,
    CatanRolloutPolicy,
    CatanSearchGame,
    type CatanEvaluatorWeights,
    type CatanSearchAction,
    type CatanSearchState,
} from '../../game/ai/catan';
import {
    MctsEngine,
    UctSelectionPolicy,
    type SearchCandidate,
    type SearchResult,
} from '../../game/ai/search';
import { ActionUtils } from '../utils/ActionUtils';

export interface BotCoachConfig {
    seed?: string | number;
    iterations?: number;
    maxDepth?: number;
    explorationConstant?: number;
    evaluatorWeights?: Partial<CatanEvaluatorWeights>;
    useSearchRanking?: boolean;
}

export interface BotCoachRecommendation {
    action: CatanSearchAction | null;
    explanation: string;
    result: SearchResult<CatanSearchAction>;
}

const DEFAULT_ITERATIONS = 100;
const DEFAULT_MAX_DEPTH = 10;
const DEFAULT_EXPLORATION_CONSTANT = 1.414;

/**
 * Returns candidates ordered best-first by visit count descending, breaking ties by mean value descending.
 */
export function rankSearchCandidates(
    candidates: readonly SearchCandidate<CatanSearchAction>[]
): SearchCandidate<CatanSearchAction>[] {
    return [...candidates].sort((a, b) => {
        if (b.visits !== a.visits) {
            return b.visits - a.visits;
        }
        return b.value - a.value;
    });
}

export function getCanonicalActionKey(action: GameAction | CatanSearchAction): string {
    const moveName = ActionUtils.getMoveName(action);
    const args = ActionUtils.getMoveArgs(action) ?? [];
    return `${moveName}:${JSON.stringify(args)}`;
}

/**
 * Re-orders filtered moves according to best-first search candidate rankings while preserving
 * relative order for any unmatched moves.
 */
export function applySearchRanking(
    moves: GameAction[],
    candidates: readonly SearchCandidate<CatanSearchAction>[]
): GameAction[] {
    if (moves.length <= 1 || candidates.length === 0) {
        return moves;
    }

    const ranked = rankSearchCandidates(candidates);
    const rankByKey = new Map<string, number>();
    ranked.forEach((candidate, index) => {
        const key = getCanonicalActionKey(candidate.action);
        if (!rankByKey.has(key)) {
            rankByKey.set(key, index);
        }
    });

    const hasMatch = moves.some((move) => rankByKey.has(getCanonicalActionKey(move)));
    if (!hasMatch) {
        return moves;
    }

    const fallbackRank = ranked.length;
    return [...moves].sort((a, b) => {
        const rankA = rankByKey.get(getCanonicalActionKey(a)) ?? fallbackRank;
        const rankB = rankByKey.get(getCanonicalActionKey(b)) ?? fallbackRank;
        return rankA - rankB;
    });
}

export function formatRecommendationExplanation(result: SearchResult<CatanSearchAction>): string {
    if (!result.action) {
        return 'No action recommended (inactive player or no legal actions available).';
    }

    const argsText =
        result.action.args && result.action.args.length > 0
            ? ` (${result.action.args.join(', ')})`
            : '';

    return `Recommended action: ${result.action.move}${argsText} (evaluated over ${result.iterations} iterations, ${result.rootVisits} root visits).`;
}

/**
 * Executes framework-neutral Catan MCTS search and returns diagnostics with best-first sorted candidates.
 */
export function executeBotCoachSearch(
    G: GameState,
    playerID: string,
    ctx: GameContext,
    config: BotCoachConfig = {}
): SearchResult<CatanSearchAction> {
    if (playerID !== ctx.currentPlayer) {
        return {
            action: null,
            rootPlayer: ctx.currentPlayer,
            iterations: 0,
            rootVisits: 0,
            candidates: [],
            seed: config.seed,
            elapsedMs: 0,
        };
    }

    const explorationConstant = config.explorationConstant ?? DEFAULT_EXPLORATION_CONSTANT;
    const evaluator = new CatanEvaluator(config.evaluatorWeights);
    const rolloutPolicy = new CatanRolloutPolicy({ evaluator });
    const selectionPolicy = new UctSelectionPolicy<CatanSearchState, CatanSearchAction>({
        explorationConstant,
    });
    const searchGame = new CatanSearchGame();
    const engine = new MctsEngine<CatanSearchState, CatanSearchAction>({
        selectionPolicy,
        evaluator,
        rolloutPolicy,
    });

    const result = engine.search(
        searchGame,
        { game: G, context: ctx },
        {
            iterations: config.iterations ?? DEFAULT_ITERATIONS,
            maxDepth: config.maxDepth ?? DEFAULT_MAX_DEPTH,
            seed: config.seed,
            explorationConstant,
        }
    );

    return {
        ...result,
        candidates: rankSearchCandidates(result.candidates),
    };
}
