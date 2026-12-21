/**
 * @jest-environment jsdom
 */
import { Client, Local } from '../adapters/runtime/boardgame';
import { CatanGame } from '../game/Game';
import { BalancedBot } from './BalancedBot';
import { BalancedMCTSBot, AggressiveMCTSBot } from '../adapters/runtime/CatanMCTSBot';
import {
    BOT_PRESETS,
    DEEP_BOT_POOL,
    FAST_BOT_POOL,
    MIXED_BOT_POOL,
    selectBotsForPreset,
} from './botCycle';
import { enumerate } from '../game/rules/enumerator';
import { toGameContext } from '../adapters/runtime/boardgameMoves';
import { PHASES } from '../game/core/constants';
import { GameState, GameAction } from '../game/core/types';
import { Ctx } from '../adapters/runtime/boardgame';

const adaptedEnumerate = (G: GameState, ctx: Ctx, playerID: string): GameAction[] => {
    return enumerate(G, toGameContext(ctx), playerID);
};

describe('Bot Presets & Autoplay Matchup', () => {
    describe('1. Bot Pool Presets (Fast, Deep, Mixed)', () => {
        it('exposes 4 Fast heuristic bots and 4 Deep MCTS counterpart bots', () => {
            expect(FAST_BOT_POOL).toHaveLength(4);
            expect(DEEP_BOT_POOL).toHaveLength(4);
            expect(MIXED_BOT_POOL).toHaveLength(8);

            expect(FAST_BOT_POOL.every((b) => b.tier === 'fast')).toBe(true);
            expect(DEEP_BOT_POOL.every((b) => b.tier === 'deep')).toBe(true);
            expect(Object.keys(BOT_PRESETS)).toEqual(['fast', 'deep', 'mixed']);
        });

        it('selects random bots exclusively from the chosen preset pool without duplicates when count <= pool size', () => {
            const fastSelection = selectBotsForPreset('fast', 3, () => 0.25);
            expect(fastSelection).toHaveLength(3);
            expect(fastSelection.every((b) => b.tier === 'fast')).toBe(true);
            expect(new Set(fastSelection.map((b) => b.id)).size).toBe(3);

            const deepSelection = selectBotsForPreset('deep', 3, () => 0.75);
            expect(deepSelection).toHaveLength(3);
            expect(deepSelection.every((b) => b.tier === 'deep')).toBe(true);
            expect(new Set(deepSelection.map((b) => b.id)).size).toBe(3);

            const mixedSelection = selectBotsForPreset('mixed', 4, () => 0.5);
            expect(mixedSelection).toHaveLength(4);
            expect(new Set(mixedSelection.map((b) => b.id)).size).toBe(4);
            const mixedIds = new Set(MIXED_BOT_POOL.map((b) => b.id));
            expect(mixedSelection.every((b) => mixedIds.has(b.id))).toBe(true);
        });
    });

    describe('2. Direct Bot Invocation', () => {
        it('invokes fast and MCTS bots through the autoplay path and receives legal action payloads', async () => {
            const client = Client({
                game: CatanGame,
                numPlayers: 3,
                debug: false,
            });
            client.start();

            const state = client.getState();
            expect(state).toBeDefined();
            if (!state) throw new Error('State is null');
            const activePlayer = state.ctx.currentPlayer;

            const balanced = new BalancedBot({ enumerate: adaptedEnumerate });
            const resBalanced = await balanced.play(state, activePlayer);
            expect(resBalanced?.action?.type).toBe('MAKE_MOVE');
            expect(resBalanced?.action?.payload?.type).toBe('placeSettlement');

            const balancedMcts = new BalancedMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'direct-bal' });
            const resBalancedMcts = await balancedMcts.play(state, activePlayer);
            expect(resBalancedMcts?.action?.type).toBe('MAKE_MOVE');
            expect(resBalancedMcts?.action?.payload?.type).toBe('placeSettlement');

            const aggressiveMcts = new AggressiveMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'direct-agg' });
            const resAggressiveMcts = await aggressiveMcts.play(state, activePlayer);
            expect(resAggressiveMcts?.action?.type).toBe('MAKE_MOVE');
            expect(resAggressiveMcts?.action?.payload?.type).toBe('placeSettlement');

            client.stop();
        });
    });

    describe('3. Game Progression & Lifecycle', () => {
        it('progresses a seeded mixed autoplay game beyond setup into gameplay phase', async () => {
            const multiplayer = Local();
            const clients: Record<string, any> = {
                '0': Client({ game: CatanGame, numPlayers: 3, playerID: '0', multiplayer, debug: false }),
                '1': Client({ game: CatanGame, numPlayers: 3, playerID: '1', multiplayer, debug: false }),
                '2': Client({ game: CatanGame, numPlayers: 3, playerID: '2', multiplayer, debug: false }),
            };

            Object.values(clients).forEach((c) => c.start());

            const bots = {
                '0': new BalancedBot({ enumerate: adaptedEnumerate, seed: 'test-seed-123' }),
                '1': new BalancedMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'test-seed-123' }),
                '2': new AggressiveMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'test-seed-123' }),
            };

            let steps = 0;
            const maxSteps = 100;

            while (steps < maxSteps) {
                const state = clients['0'].getState();
                if (!state || state.ctx.phase === PHASES.GAMEPLAY) {
                    break;
                }

                const activePlayers = state.ctx.activePlayers
                    ? Object.keys(state.ctx.activePlayers)
                    : [state.ctx.currentPlayer];

                let moved = false;
                for (const playerID of activePlayers) {
                    const bot = bots[playerID as keyof typeof bots];
                    const client = clients[playerID];
                    if (!bot || !client) continue;

                    const result = await bot.play(state, playerID);
                    if (result && result.action) {
                        const action = result.action;
                        const moveName = action.payload ? action.payload.type : action.type;
                        const args = action.payload ? action.payload.args : [];

                        if (moveName && client.moves[moveName]) {
                            client.moves[moveName](...args);
                            moved = true;
                            break;
                        }
                    }
                }

                if (!moved) break;
                steps++;
            }

            const stateAfterSetup = clients['0'].getState();
            expect(stateAfterSetup?.ctx.phase).toBe(PHASES.GAMEPLAY);

            Object.values(clients).forEach((c) => c.stop());
        }, 30000);

        it('executes gameplay turns without infinite loops or invalid moves', async () => {
            const multiplayer = Local();
            const clients: Record<string, any> = {
                '0': Client({ game: CatanGame, numPlayers: 3, playerID: '0', multiplayer, debug: false }),
                '1': Client({ game: CatanGame, numPlayers: 3, playerID: '1', multiplayer, debug: false }),
                '2': Client({ game: CatanGame, numPlayers: 3, playerID: '2', multiplayer, debug: false }),
            };

            Object.values(clients).forEach((c) => c.start());

            const bots = {
                '0': new BalancedBot({ enumerate: adaptedEnumerate, seed: 'gameplay-seed' }),
                '1': new BalancedMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'gameplay-seed' }),
                '2': new AggressiveMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'gameplay-seed' }),
            };

            let steps = 0;
            const maxSteps = 30;
            let turnProgressedInGameplay = false;

            while (steps < maxSteps) {
                const state = clients['0'].getState();
                if (!state || state.ctx.gameover) break;

                if (state.ctx.phase === PHASES.GAMEPLAY) {
                    turnProgressedInGameplay = true;
                }

                const activePlayers = state.ctx.activePlayers
                    ? Object.keys(state.ctx.activePlayers)
                    : [state.ctx.currentPlayer];

                let moved = false;
                for (const playerID of activePlayers) {
                    const bot = bots[playerID as keyof typeof bots];
                    const client = clients[playerID];
                    if (!bot || !client) continue;

                    const result = await bot.play(state, playerID);
                    if (result && result.action) {
                        const action = result.action;
                        const moveName = action.payload ? action.payload.type : action.type;
                        const args = action.payload ? action.payload.args : [];

                        if (moveName && client.moves[moveName]) {
                            client.moves[moveName](...args);
                            moved = true;
                            break;
                        }
                    }
                }

                if (!moved) break;
                steps++;
            }

            expect(turnProgressedInGameplay).toBe(true);
            const finalState = clients['0'].getState();
            expect(finalState).toBeDefined();

            Object.values(clients).forEach((c) => c.stop());
        }, 30000);
    });
});
