/**
 * @jest-environment jsdom
 */
import { CatanMCTSBot } from './CatanMCTSBot';
import {
    AGGRESSIVE_MCTS_PROFILE,
    BALANCED_MCTS_PROFILE,
    DEFENSIVE_MCTS_PROFILE,
    EXPANSIVE_MCTS_PROFILE,
    MCTS_BOT_PROFILES,
} from './profiles/MctsBotProfile';
import {
    AggressiveMCTSBot,
    BalancedMCTSBot,
    CatanMCTSRuntimeAdapter,
    DefensiveMCTSBot,
    ExpansiveMCTSBot,
} from '../adapters/runtime/CatanMCTSBot';
import { Bot } from '../adapters/runtime/boardgame';
import { CatanEvaluator } from '../game/ai/catan/CatanEvaluator';
import { CatanSearchGame } from '../game/ai/catan/CatanSearchGame';
import { createMockGameState, createTestPlayer } from '../game/testUtils';
import { RollStatus, TerrainType, type GameContext } from '../game/core/types';
import { PHASES, STAGES, type GameStage } from '../game/core/constants';
import { generateBoard } from '../game/generation/boardGen';

function createSetupState(currentPlayer = '0') {
    const { hexes, ports } = generateBoard();
    const desertHex = Object.values(hexes).find((h) => h.terrain === TerrainType.Desert);
    const game = createMockGameState({
        board: { hexes, ports, vertices: {}, edges: {} },
        players: {
            '0': createTestPlayer('0', { victoryPoints: 0 }),
            '1': createTestPlayer('1', { victoryPoints: 0 }),
        },
        robberLocation: desertHex?.id || '0,0,0',
        setupPhase: { activeRound: 1 },
        setupOrder: ['0', '1', '1', '0'],
    });

    const ctx: GameContext = {
        currentPlayer,
        turn: 1,
        phase: PHASES.SETUP,
        stagesByPlayer: { [currentPlayer]: STAGES.PLACE_SETTLEMENT },
        numPlayers: 2,
        gameover: null,
    };

    return { game, ctx };
}

function createGameplayState(currentPlayer = '0', stage: GameStage = STAGES.ACTING) {
    const { hexes, ports } = generateBoard();
    const desertHex = Object.values(hexes).find((h) => h.terrain === TerrainType.Desert);
    const game = createMockGameState({
        board: { hexes, ports, vertices: {}, edges: {} },
        players: {
            '0': createTestPlayer('0', {
                victoryPoints: 2,
                resources: { wood: 3, brick: 3, wheat: 3, sheep: 3, ore: 3 },
            }),
            '1': createTestPlayer('1', {
                victoryPoints: 2,
                resources: { wood: 1, brick: 1, wheat: 1, sheep: 1, ore: 1 },
            }),
        },
        robberLocation: desertHex?.id || '0,0,0',
        rollStatus: stage === STAGES.ROLLING ? RollStatus.IDLE : RollStatus.RESOLVED,
    });

    const ctx: GameContext = {
        currentPlayer,
        turn: 3,
        phase: PHASES.GAMEPLAY,
        stagesByPlayer: { [currentPlayer]: stage },
        numPlayers: 2,
        gameover: null,
    };

    return { game, ctx };
}

describe('Converged CatanMCTSBot & Strategy Counterparts', () => {
    describe('1. Architectural Boundary & Configuration', () => {
        it('operates as a framework-neutral bot without extending boardgame.io Bot and uses fast rollout defaults', () => {
            const bot = new CatanMCTSBot();

            expect(bot).not.toBeInstanceOf(Bot);
            expect(bot.profile).toEqual(BALANCED_MCTS_PROFILE);
            expect(bot.iterations).toBe(80);
            expect(bot.maxDepth).toBe(12);
            expect(bot.explorationConstant).toBe(1.414);
            expect(bot.rolloutEvalWeight).toBe(0);
        });

        it('respects custom configuration overrides and playoutDepth precedence', () => {
            const botCustom = new CatanMCTSBot({
                iterations: 40,
                playoutDepth: 6,
                explorationConstant: 2.0,
                rolloutEvalWeight: 5,
                profile: AGGRESSIVE_MCTS_PROFILE,
            });

            expect(botCustom.iterations).toBe(40);
            expect(botCustom.maxDepth).toBe(6);
            expect(botCustom.explorationConstant).toBe(2.0);
            expect(botCustom.rolloutEvalWeight).toBe(5);
            expect(botCustom.profile).toEqual(AGGRESSIVE_MCTS_PROFILE);

            const botMaxDepthOnly = new CatanMCTSBot({ maxDepth: 15 });
            expect(botMaxDepthOnly.maxDepth).toBe(15);

            const botPrecedence = new CatanMCTSBot({ playoutDepth: 9, maxDepth: 20 });
            expect(botPrecedence.maxDepth).toBe(9);
        });

        it('isolates boardgame.io Bot inheritance inside adapters/runtime for all four MCTS counterparts', async () => {
            const adapters = [
                new CatanMCTSRuntimeAdapter({ iterations: 6, playoutDepth: 3, seed: 'a0' }),
                new BalancedMCTSBot({ iterations: 6, playoutDepth: 3, seed: 'a1' }),
                new AggressiveMCTSBot({ iterations: 6, playoutDepth: 3, seed: 'a2' }),
                new DefensiveMCTSBot({ iterations: 6, playoutDepth: 3, seed: 'a3' }),
                new ExpansiveMCTSBot({ iterations: 6, playoutDepth: 3, seed: 'a4' }),
            ];

            const { game } = createSetupState('0');
            const rawCtx: any = {
                currentPlayer: '0',
                turn: 1,
                phase: PHASES.SETUP,
                activePlayers: { '0': STAGES.PLACE_SETTLEMENT },
                numPlayers: 2,
                gameover: null,
            };

            for (const adapter of adapters) {
                expect(adapter).toBeInstanceOf(Bot);
                const result = await adapter.play({ G: game, ctx: rawCtx }, '0');
                expect(result?.action?.type).toBe('MAKE_MOVE');
                expect(result?.action?.payload?.type).toBe('placeSettlement');
            }
        });
    });

    describe('2. Strategy Counterpart Differentiation', () => {
        it('provides four distinct MCTS profiles matching Balanced, Aggressive, Defensive, and Expansive', () => {
            expect(MCTS_BOT_PROFILES.map((p) => p.id)).toEqual([
                'balanced',
                'aggressive',
                'defensive',
                'expansive',
            ]);

            // Defensive values vertical city + ore/wheat engine highest
            expect(DEFENSIVE_MCTS_PROFILE.evaluatorWeights.cities).toBeGreaterThan(
                EXPANSIVE_MCTS_PROFILE.evaluatorWeights.cities ?? 0
            );
            expect(DEFENSIVE_MCTS_PROFILE.evaluatorWeights.synergyOreWheat).toBeGreaterThan(
                EXPANSIVE_MCTS_PROFILE.evaluatorWeights.synergyOreWheat ?? 0
            );

            // Expansive values settlements, roads, and settlement spots highest
            expect(EXPANSIVE_MCTS_PROFILE.evaluatorWeights.settlements).toBeGreaterThan(
                DEFENSIVE_MCTS_PROFILE.evaluatorWeights.settlements ?? 0
            );
            expect(EXPANSIVE_MCTS_PROFILE.evaluatorWeights.roadLength).toBeGreaterThan(
                DEFENSIVE_MCTS_PROFILE.evaluatorWeights.roadLength ?? 0
            );

            // Aggressive values production advantage (opponent pressure) highest
            expect(AGGRESSIVE_MCTS_PROFILE.evaluatorWeights.productionAdvantage).toBeGreaterThan(
                BALANCED_MCTS_PROFILE.evaluatorWeights.productionAdvantage ?? 0
            );
            expect(AGGRESSIVE_MCTS_PROFILE.evaluatorWeights.productionAdvantage).toBeGreaterThan(
                DEFENSIVE_MCTS_PROFILE.evaluatorWeights.productionAdvantage ?? 0
            );
        });

        it('evaluates city-heavy vs road-heavy states consistently with Defensive vs Expansive intent', () => {
            const searchGame = new CatanSearchGame();
            const h1 = { q: 0, r: 0, s: 0 };
            const h2 = { q: 1, r: -1, s: 0 };
            const h3 = { q: 0, r: 1, s: -1 };
            const id1 = `${h1.q},${h1.r},${h1.s}`;
            const id2 = `${h2.q},${h2.r},${h2.s}`;
            const id3 = `${h3.q},${h3.r},${h3.s}`;
            const v1 = `${id1}::${id2}::${id3}`;

            const stateCity = createMockGameState({
                board: {
                    hexes: {
                        [id1]: { id: id1, coords: h1, terrain: TerrainType.Mountains, tokenValue: 6 },
                        [id2]: { id: id2, coords: h2, terrain: TerrainType.Fields, tokenValue: 8 },
                        [id3]: { id: id3, coords: h3, terrain: TerrainType.Forest, tokenValue: 5 },
                    },
                    vertices: { [v1]: { owner: '0', type: 'city' } },
                    edges: {
                        [`${id1}::${id2}`]: { owner: '1' },
                        [`${id1}::${id3}`]: { owner: '1' },
                        [`${id2}::${id3}`]: { owner: '1' },
                    },
                    ports: {},
                },
                players: {
                    '0': createTestPlayer('0', { victoryPoints: 2, settlements: [v1], roads: [] }),
                    '1': createTestPlayer('1', {
                        victoryPoints: 2,
                        settlements: [],
                        roads: [`${id1}::${id2}`, `${id1}::${id3}`, `${id2}::${id3}`],
                    }),
                },
            });

            const context: GameContext = {
                currentPlayer: '0',
                turn: 5,
                phase: PHASES.GAMEPLAY,
                stagesByPlayer: { '0': STAGES.ACTING },
                numPlayers: 2,
                gameover: null,
            };

            const defensiveEval = new CatanEvaluator(DEFENSIVE_MCTS_PROFILE.evaluatorWeights);
            const expansiveEval = new CatanEvaluator(EXPANSIVE_MCTS_PROFILE.evaluatorWeights);

            const defensiveUtility = defensiveEval.evaluate(searchGame, { game: stateCity, context }, false);
            const expansiveUtility = expansiveEval.evaluate(searchGame, { game: stateCity, context }, false);

            expect(defensiveUtility['0'] - defensiveUtility['1']).toBeGreaterThan(
                expansiveUtility['0'] - expansiveUtility['1']
            );
        });
    });

    describe('3. Lifecycle, Determinism & Safety', () => {
        it('handles setup, rolling, acting, robber, inactive, and terminal states', async () => {
            const setup = createSetupState('0');
            const bot = new CatanMCTSBot({ iterations: 10, playoutDepth: 4, seed: 'lifecycle-seed' });

            const setupRes = await bot.play({ G: setup.game, ctx: setup.ctx }, '0');
            expect(setupRes?.action?.payload?.type).toBe('placeSettlement');

            const rolling = createGameplayState('0', STAGES.ROLLING);
            const rollRes = await bot.play({ G: rolling.game, ctx: rolling.ctx }, '0');
            expect(['rollDice', 'resolveRoll']).toContain(rollRes?.action?.payload?.type);

            const robber = createGameplayState('0', STAGES.ROBBER);
            const robberRes = await bot.play({ G: robber.game, ctx: robber.ctx }, '0');
            expect(robberRes?.action?.payload?.type).toBe('dismissRobber');

            const acting = createGameplayState('0', STAGES.ACTING);
            const inactiveRes = await bot.play({ G: acting.game, ctx: acting.ctx }, '1');
            expect(inactiveRes).toBeUndefined();

            acting.ctx.gameover = { winner: '0' };
            const terminalRes = await bot.play({ G: acting.game, ctx: acting.ctx }, '0');
            expect(terminalRes).toBeUndefined();
        });

        it('produces identical results for a fixed seed, respects budget, and does not mutate input state', async () => {
            const { game, ctx } = createGameplayState('0', STAGES.ACTING);
            const snapshot = JSON.stringify({ game, ctx });

            const bot1 = new CatanMCTSBot({
                iterations: 20,
                playoutDepth: 5,
                seed: 'repro-seed-99',
                profile: EXPANSIVE_MCTS_PROFILE,
            });
            const bot2 = new CatanMCTSBot({
                iterations: 20,
                playoutDepth: 5,
                seed: 'repro-seed-99',
                profile: EXPANSIVE_MCTS_PROFILE,
            });

            const res1 = await bot1.play({ G: game, ctx }, '0');
            const res2 = await bot2.play({ G: game, ctx }, '0');

            expect(res1).toEqual(res2);
            expect(res1.iterations).toBe(20);
            expect(res1.rootVisits).toBe(20);
            expect(JSON.stringify({ game, ctx })).toBe(snapshot);
        });
    });
});
