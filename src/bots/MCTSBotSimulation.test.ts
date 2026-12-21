/**
 * @jest-environment jsdom
 */
import { Client, Local } from '../adapters/runtime/boardgame';
import { toGameContext } from '../adapters/runtime/boardgameMoves';
import { CatanGame } from '../game/Game';
import { CatanMCTSBot } from './CatanMCTSBot';
import { AGGRESSIVE_MCTS_PROFILE, BALANCED_MCTS_PROFILE } from './profiles/MctsBotProfile';
import type { CatanPlayerBot } from './CatanPlayerBot';

describe('Converged MCTS Counterpart Simulation', () => {
    it('runs bounded seeded matches between Balanced (MCTS) and Aggressive (MCTS)', async () => {
        const TOTAL_MATCHES = 2;
        const MAX_STEPS_PER_MATCH = 30;
        const BOT_BUDGET = { iterations: 8, playoutDepth: 4 };

        let balancedWins = 0;
        let aggressiveWins = 0;
        let draws = 0;
        let totalSteps = 0;

        for (let match = 0; match < TOTAL_MATCHES; match++) {
            const multiplayer = Local();
            const client0 = Client({
                game: CatanGame,
                numPlayers: 2,
                playerID: '0',
                multiplayer,
                debug: false,
            });
            const client1 = Client({
                game: CatanGame,
                numPlayers: 2,
                playerID: '1',
                multiplayer,
                debug: false,
            });

            client0.start();
            client1.start();

            const p0IsBalanced = match % 2 === 0;
            const balancedId = p0IsBalanced ? '0' : '1';
            const aggressiveId = p0IsBalanced ? '1' : '0';

            const bots: Record<string, CatanPlayerBot> = {
                [balancedId]: new CatanMCTSBot({
                    ...BOT_BUDGET,
                    profile: BALANCED_MCTS_PROFILE,
                    seed: `balanced-mcts-${match}`,
                }),
                [aggressiveId]: new CatanMCTSBot({
                    ...BOT_BUDGET,
                    profile: AGGRESSIVE_MCTS_PROFILE,
                    seed: `aggressive-mcts-${match}`,
                }),
            };

            let steps = 0;
            const getState = () => client0.getState();

            while (getState() && !getState()?.ctx.gameover && steps < MAX_STEPS_PER_MATCH) {
                const state = getState();
                if (!state) break;

                const ctx = toGameContext(state.ctx);
                const playerID = ctx.currentPlayer;
                const bot = bots[playerID];
                if (!bot) break;

                const decision = await bot.chooseMove({ G: state.G, ctx, playerID });
                if (!decision) break;

                const client = playerID === '0' ? client0 : client1;
                const moveFn = client.moves[decision.action.move];
                if (!moveFn) break;
                moveFn(...decision.action.args);
                steps++;
            }

            totalSteps += steps;
            const finalState = getState();
            if (finalState?.ctx.gameover) {
                const winnerId = finalState.ctx.gameover.winner;
                if (winnerId === balancedId) {
                    balancedWins++;
                } else if (winnerId === aggressiveId) {
                    aggressiveWins++;
                } else {
                    draws++;
                }
            } else {
                draws++;
            }

            client0.stop();
            client1.stop();
        }

        expect(balancedWins + aggressiveWins + draws).toBe(TOTAL_MATCHES);
        expect(totalSteps).toBeGreaterThan(0);
    }, 30000);
});
