import { Bot, type Ctx } from './boardgame';
import { toGameContext } from './boardgameMoves';
import type { GameState, MakeMoveAction } from '../../game/core/types';
import type { CatanBotFactory, CatanPlayerBot } from '../../bots/CatanPlayerBot';

export type BoardgameBotConstructor = new (config?: Record<string, unknown>) => Bot;

/**
 * Wraps any framework-neutral CatanPlayerBot factory in a boardgame.io Bot subclass
 * for compatibility with boardgame.io's Local({ bots }) backend until #470 removes it.
 */
export function toBoardgameBotClass(factory: CatanBotFactory): BoardgameBotConstructor {
    return class AdaptedBoardgameBot extends Bot {
        private readonly innerBot: CatanPlayerBot;

        constructor(config: Record<string, unknown> = {}) {
            super({ enumerate: () => [], ...config });
            const seed =
                typeof config.seed === 'string' || typeof config.seed === 'number'
                    ? config.seed
                    : undefined;
            this.innerBot = factory({ seed });
        }

        async play(state: { G: GameState; ctx: Ctx }, playerID: string): Promise<any> {
            const decision = await this.innerBot.chooseMove({
                G: state.G,
                ctx: toGameContext(state.ctx),
                playerID,
            });

            if (!decision) {
                return undefined;
            }

            return {
                action: {
                    type: 'MAKE_MOVE' as const,
                    payload: {
                        type: decision.action.move,
                        args: decision.action.args,
                        playerID,
                    } as MakeMoveAction['payload'],
                },
                metadata: decision.metadata,
                iterations: decision.metadata?.iterations,
                rootVisits: decision.metadata?.rootVisits,
            };
        }
    };
}

export function toBoardgameBotsMap(
    bots: Record<string, CatanBotFactory>
): Record<string, BoardgameBotConstructor> {
    return Object.fromEntries(
        Object.entries(bots).map(([seat, factory]) => [seat, toBoardgameBotClass(factory)])
    );
}
