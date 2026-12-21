import type { BotMove, GameAction, GameContext, GameState } from '../game/core/types';
import { Coach } from '../game/analysis/coach';
import { enumerate as enumerateLegalMoves } from '../game/rules/enumerator';
import { SeededSearchRandom } from '../game/ai/search/SearchRandom';
import { BotCoach } from './BotCoach';
import { ActionUtils } from './utils/ActionUtils';
import { BALANCED_PROFILE, type BotProfile } from './profiles/BotProfile';
import type { BotConfig, BotDecision, BotTurnInput, CatanPlayerBot } from './CatanPlayerBot';

const DEFAULT_GREED_FACTOR = 0.6;

export type BotMoveEnumerator = (G: GameState, ctx: GameContext, playerID: string) => GameAction[];

export interface CatanBotConfig extends BotConfig {
    readonly enumerate?: BotMoveEnumerator;
}

function toBotMove(action: GameAction): BotMove {
    if ('payload' in action) {
        return {
            move: action.payload.type,
            args: action.payload.args,
        } as BotMove;
    }
    return action;
}

export class CatanBot implements CatanPlayerBot {
    public readonly name: string;
    protected readonly profile: BotProfile;
    private readonly enumerateMoves: BotMoveEnumerator;
    private readonly randomNext: () => number;

    constructor(config: CatanBotConfig = {}, profile: BotProfile = BALANCED_PROFILE) {
        this.profile = profile;
        this.name = profile.name;
        this.enumerateMoves = config.enumerate ?? enumerateLegalMoves;
        if (config.seed !== undefined) {
            const seeded = new SeededSearchRandom(config.seed);
            this.randomNext = () => seeded.next();
        } else {
            this.randomNext = () => Math.random();
        }
    }

    /**
     * Selects an index from the list using a geometric distribution.
     * Favors lower indices (better moves).
     */
    private pickWeightedIndex(count: number, p = DEFAULT_GREED_FACTOR): number {
        if (count <= 1) return 0;

        let index = 0;
        while (index < count - 1) {
            if (this.randomNext() < p) {
                return index;
            }
            index++;
        }
        return index;
    }

    chooseMove({ G, ctx, playerID }: BotTurnInput): BotDecision | null {
        if (ctx.gameover || playerID !== ctx.currentPlayer) {
            return null;
        }

        const allMoves = this.enumerateMoves(G, ctx, playerID);
        if (!allMoves || allMoves.length === 0) {
            return null;
        }

        const coach = new Coach(G);
        const botCoach = new BotCoach(G, coach, this.profile, {}, this.randomNext);
        const bestMoves = botCoach.filterOptimalMoves(allMoves, playerID, ctx);
        const candidates = bestMoves.length > 0 ? bestMoves : allMoves;

        const selectedIndex = this.pickWeightedIndex(candidates.length, DEFAULT_GREED_FACTOR);
        // eslint-disable-next-line security/detect-object-injection
        const selectedMove = candidates[selectedIndex];
        if (!selectedMove) {
            return null;
        }

        // Normalize into a Catan domain BotMove without transport envelopes
        const normalizedAction = toBotMove(selectedMove);
        if (!ActionUtils.getMoveName(normalizedAction)) {
            return null;
        }

        return {
            action: normalizedAction,
            metadata: { message: `CatanBot (${this.profile.name})` },
        };
    }
}
