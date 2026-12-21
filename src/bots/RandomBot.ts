import type { BotMove, GameAction, GameContext, GameState } from '../game/core/types';
import { enumerate as enumerateLegalMoves } from '../game/rules/enumerator';
import { SeededSearchRandom } from '../game/ai/search/SearchRandom';
import type { BotConfig, BotDecision, BotTurnInput, CatanPlayerBot } from './CatanPlayerBot';

export type RandomBotEnumerator = (G: GameState, ctx: GameContext, playerID: string) => GameAction[];

export interface RandomCatanBotConfig extends BotConfig {
    readonly enumerate?: RandomBotEnumerator;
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

/**
 * Framework-neutral random Catan bot replacing boardgame.io/ai's RandomBot.
 */
export class RandomCatanBot implements CatanPlayerBot {
    public readonly name = 'Random Bot';
    private readonly enumerateMoves: RandomBotEnumerator;
    private readonly pickIndex: (length: number) => number;

    constructor(config: RandomCatanBotConfig = {}) {
        this.enumerateMoves = config.enumerate ?? enumerateLegalMoves;
        if (config.seed !== undefined) {
            const seeded = new SeededSearchRandom(config.seed);
            this.pickIndex = (length: number) => seeded.integer(length);
        } else {
            this.pickIndex = (length: number) => Math.floor(Math.random() * length);
        }
    }

    chooseMove({ G, ctx, playerID }: BotTurnInput): BotDecision | null {
        if (ctx.gameover || playerID !== ctx.currentPlayer) {
            return null;
        }

        const legalMoves = this.enumerateMoves(G, ctx, playerID);
        if (!legalMoves || legalMoves.length === 0) {
            return null;
        }

        const selectedIndex = this.pickIndex(legalMoves.length);
        // eslint-disable-next-line security/detect-object-injection
        const selected = legalMoves[selectedIndex];
        if (!selected) {
            return null;
        }

        return {
            action: toBotMove(selected),
            metadata: { message: this.name },
        };
    }
}
