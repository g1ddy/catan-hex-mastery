/**
 * @jest-environment jsdom
 */
import { Client, Local } from '../adapters/runtime/boardgame';
import { CatanGame } from '../game/Game';
import { CatanMCTSRuntimeAdapter } from './CatanMCTSBot';
import { MonteCatanoRuntimeAdapter } from '../adapters/runtime/MonteCatanoBot';

describe('MonteCatanoBot vs CatanMCTSBot Simulation', () => {
    it('runs bounded seeded matches between MonteCatanoBot and CatanMCTSBot', async () => {
        const TOTAL_MATCHES = 2;
        const MAX_STEPS_PER_MATCH = 30;
        const BOT_BUDGET = { iterations: 8, playoutDepth: 4 };

        let monteCatanoWins = 0;
        let originalMCTSWins = 0;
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

            // Alternate starting positions to be fair
            const p0IsMonte = match % 2 === 0;
            const monteCatanoId = p0IsMonte ? '0' : '1';
            const originalMCTSId = p0IsMonte ? '1' : '0';

            const bots = {
                [monteCatanoId]: new MonteCatanoRuntimeAdapter({ ...BOT_BUDGET, seed: `monte-${match}` }),
                [originalMCTSId]: new CatanMCTSRuntimeAdapter({ ...BOT_BUDGET, seed: `mcts-${match}` }),
            };

            let steps = 0;
            // Use Client state directly since MCTSBot expects the full `State` object
            const getState = () => client0.getState();

            while (getState() && !getState()?.ctx.gameover && steps < MAX_STEPS_PER_MATCH) {
                const state = getState() as any;
                if (!state) break;

                const activePlayers = state.ctx.activePlayers ? Object.keys(state.ctx.activePlayers) : [state.ctx.currentPlayer];
                let moved = false;

                for (const playerID of activePlayers) {
                    const bot = bots[playerID];
                    if (!bot) continue;

                    const result = await bot.play(state, playerID);
                    if (result && result.action) {
                        const { action } = result;
                        const moveName = 'payload' in action ? action.payload.type : (action as any).type || (action as any).move;
                        const args = 'payload' in action ? action.payload.args : (action as any).payload?.args || (action as any).args || [];

                        const client = playerID === '0' ? client0 : client1;
                        if (moveName && client.moves[moveName]) {
                            client.moves[moveName](...args);
                            moved = true;
                            break; // Stop active player iteration so we refresh state
                        }
                    }
                }

                if (!moved) {
                    break;
                }
                steps++;
            }

            totalSteps += steps;
            const finalState = getState();
            if (finalState?.ctx.gameover) {
                const winnerId = finalState.ctx.gameover.winner;
                if (winnerId === monteCatanoId) {
                    monteCatanoWins++;
                } else if (winnerId === originalMCTSId) {
                    originalMCTSWins++;
                } else {
                    draws++;
                }
            } else {
                draws++;
            }

            client0.stop();
            client1.stop();
        }

        expect(monteCatanoWins + originalMCTSWins + draws).toBe(TOTAL_MATCHES);
        expect(totalSteps).toBeGreaterThan(0);
    }, 30000);
});
