import {
    CatanEvaluator,
    CatanRolloutPolicy,
    CatanSearchGame,
    type CatanEvaluatorWeights,
    type CatanSearchAction,
    type CatanSearchState,
} from '../game/ai/catan';
import { MctsEngine, UctSelectionPolicy } from '../game/ai/search';
import { BALANCED_MCTS_PROFILE, type MctsBotProfile } from './profiles/MctsBotProfile';
import type { BotConfig, BotDecision, BotTurnInput, CatanPlayerBot } from './CatanPlayerBot';

export interface CatanMCTSBotConfig extends BotConfig {
    iterations?: number;
    playoutDepth?: number;
    maxDepth?: number;
    explorationConstant?: number;
    rolloutEvalWeight?: number;
    profile?: MctsBotProfile;
    evaluatorWeights?: Partial<CatanEvaluatorWeights>;
    rolloutWeights?: Partial<Record<string, number>>;
}

const DEFAULT_ITERATIONS = 80;
const DEFAULT_PLAYOUT_DEPTH = 12;
const DEFAULT_EXPLORATION_CONSTANT = 1.414;
const DEFAULT_ROLLOUT_EVAL_WEIGHT = 0;

/**
 * Unified, framework-neutral Catan MCTS bot supporting strategy profiles
 * (Balanced, Aggressive, Defensive, Expansive).
 *
 * Uses fast base-weight rollouts (`rolloutEvalWeight: 0`) by default and applies
 * full strategic `CatanEvaluator` scoring at rollout leaves to keep turn latency snappy.
 */
export class CatanMCTSBot implements CatanPlayerBot {
    public readonly name: string;
    public readonly iterations: number;
    public readonly maxDepth: number;
    public readonly explorationConstant: number;
    public readonly rolloutEvalWeight: number;
    public readonly initialSeed?: string | number;
    public readonly profile: MctsBotProfile;
    public readonly evaluatorWeights: Partial<CatanEvaluatorWeights>;

    private readonly searchGame: CatanSearchGame;
    private readonly engine: MctsEngine<CatanSearchState, CatanSearchAction>;

    constructor(config: CatanMCTSBotConfig = {}) {
        this.profile = config.profile ?? BALANCED_MCTS_PROFILE;
        this.name = this.profile.name;
        this.iterations = config.iterations ?? DEFAULT_ITERATIONS;
        this.maxDepth = config.playoutDepth ?? config.maxDepth ?? DEFAULT_PLAYOUT_DEPTH;
        this.explorationConstant = config.explorationConstant ?? DEFAULT_EXPLORATION_CONSTANT;
        this.rolloutEvalWeight = config.rolloutEvalWeight ?? DEFAULT_ROLLOUT_EVAL_WEIGHT;
        this.initialSeed = config.seed;
        this.evaluatorWeights = config.evaluatorWeights ?? this.profile.evaluatorWeights;

        const evaluator = new CatanEvaluator(this.evaluatorWeights);
        const rolloutPolicy = new CatanRolloutPolicy({
            evaluator,
            evalWeight: this.rolloutEvalWeight,
            customWeights: config.rolloutWeights ?? this.profile.rolloutWeights,
        });
        const selectionPolicy = new UctSelectionPolicy<CatanSearchState, CatanSearchAction>({
            explorationConstant: this.explorationConstant,
        });

        this.searchGame = new CatanSearchGame();
        this.engine = new MctsEngine<CatanSearchState, CatanSearchAction>({
            selectionPolicy,
            evaluator,
            rolloutPolicy,
        });
    }

    chooseMove({ G, ctx: context, playerID }: BotTurnInput): BotDecision | null {
        if (context.gameover || playerID !== context.currentPlayer) {
            return null;
        }

        const searchState: CatanSearchState = { game: G, context };
        const searchSeed =
            this.initialSeed !== undefined
                ? `${this.initialSeed}-${context.turn}-${context.phase}-${playerID}`
                : undefined;

        const result = this.engine.search(this.searchGame, searchState, {
            iterations: this.iterations,
            maxDepth: this.maxDepth,
            seed: searchSeed,
            explorationConstant: this.explorationConstant,
        });

        if (!result.action) {
            return null;
        }

        return {
            action: result.action,
            metadata: {
                message: `${this.profile.name} (${playerID})`,
                iterations: result.iterations,
                rootVisits: result.rootVisits,
            },
        };
    }
}
