/**
 * @jest-environment jsdom
 */
import { Client, Local } from '../adapters/runtime/boardgame';
import { CatanGame } from '../game/Game';
import { BalancedBot } from './BalancedBot';
import { CatanMCTSBot } from './CatanMCTSBot';
import { AGGRESSIVE_MCTS_PROFILE, BALANCED_MCTS_PROFILE } from './profiles/MctsBotProfile';
import type { CatanPlayerBot } from './CatanPlayerBot';
import {
    BOT_PRESETS,
    DEEP_BOT_POOL,
    FAST_BOT_POOL,
    MIXED_BOT_POOL,
    selectBotsForPreset,
} from './botCycle';
import { toGameContext } from '../adapters/runtime/boardgameMoves';
import { PHASES } from '../game/core/constants';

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
        it('invokes fast and MCTS bots through CatanPlayerBot.chooseMove and receives legal BotMove decisions', async () => {
            const client = Client({
                game: CatanGame,
                numPlayers: 3,
                debug: false,
            });
            client.start();

            const state = client.getState();
            expect(state).toBeDefined();
            if (!state) throw new Error('State is null');
            const ctx = toGameContext(state.ctx);
            const activePlayer = ctx.currentPlayer;

            const balanced = new BalancedBot({ seed: 'direct-fast' });
            const resBalanced = await balanced.chooseMove({ G: state.G, ctx, playerID: activePlayer });
            expect(resBalanced?.action.move).toBe('placeSettlement');

            const balancedMcts = new CatanMCTSBot({
                iterations: 8,
                playoutDepth: 4,
                seed: 'direct-bal',
                profile: BALANCED_MCTS_PROFILE,
            });
            const resBalancedMcts = await balancedMcts.chooseMove({ G: state.G, ctx, playerID: activePlayer });
            expect(resBalancedMcts?.action.move).toBe('placeSettlement');

            const aggressiveMcts = new CatanMCTSBot({
                iterations: 8,
                playoutDepth: 4,
                seed: 'direct-agg',
                profile: AGGRESSIVE_MCTS_PROFILE,
            });
            const resAggressiveMcts = await aggressiveMcts.chooseMove({ G: state.G, ctx, playerID: activePlayer });
            expect(resAggressiveMcts?.action.move).toBe('placeSettlement');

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

            const bots: Record<string, CatanPlayerBot> = {
                '0': new BalancedBot({ seed: 'test-seed-123' }),
                '1': new CatanMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'test-seed-123', profile: BALANCED_MCTS_PROFILE }),
                '2': new CatanMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'test-seed-123', profile: AGGRESSIVE_MCTS_PROFILE }),
            };

            let steps = 0;
            const maxSteps = 100;

            while (steps < maxSteps) {
                const state = clients['0'].getState();
                if (!state || state.ctx.phase === PHASES.GAMEPLAY) {
                    break;
                }

                const ctx = toGameContext(state.ctx);
                const playerID = ctx.currentPlayer;
                const bot = bots[playerID];
                const client = clients[playerID];
                if (!bot || !client) break;

                const decision = await bot.chooseMove({ G: state.G, ctx, playerID });
                if (!decision) break;

                const moveFn = client.moves[decision.action.move];
                if (!moveFn) break;
                moveFn(...decision.action.args);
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

            const bots: Record<string, CatanPlayerBot> = {
                '0': new BalancedBot({ seed: 'gameplay-seed' }),
                '1': new CatanMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'gameplay-seed', profile: BALANCED_MCTS_PROFILE }),
                '2': new CatanMCTSBot({ iterations: 8, playoutDepth: 4, seed: 'gameplay-seed', profile: AGGRESSIVE_MCTS_PROFILE }),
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

                const ctx = toGameContext(state.ctx);
                const playerID = ctx.currentPlayer;
                const bot = bots[playerID];
                const client = clients[playerID];
                if (!bot || !client) break;

                const decision = await bot.chooseMove({ G: state.G, ctx, playerID });
                if (!decision) break;

                const moveFn = client.moves[decision.action.move];
                if (!moveFn) break;
                moveFn(...decision.action.args);
                steps++;
            }

            expect(turnProgressedInGameplay).toBe(true);
            const finalState = clients['0'].getState();
            expect(finalState).toBeDefined();

            Object.values(clients).forEach((c) => c.stop());
        }, 30000);
    });
});
