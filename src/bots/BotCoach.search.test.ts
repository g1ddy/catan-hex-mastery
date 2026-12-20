/**
 * @jest-environment jsdom
 */
import { BotCoach } from './BotCoach';
import {
    applySearchRanking,
    rankSearchCandidates,
} from './logic/BotCoachSearch';
import { Coach } from '../game/analysis/coach';
import { BALANCED_PROFILE } from './profiles/BotProfile';
import { createMockGameState, createTestPlayer } from '../game/testUtils';
import { generateBoard } from '../game/generation/boardGen';
import { PHASES, STAGES, type GameStage } from '../game/core/constants';
import { RollStatus, TerrainType, type GameAction, type GameContext, type GameState } from '../game/core/types';
import { enumerate } from '../game/rules/enumerator';
import type { CatanSearchAction } from '../game/ai/catan';
import type { SearchCandidate } from '../game/ai/search';

function createSetupFixture(currentPlayer = '0'): { G: GameState; ctx: GameContext } {
    const { hexes, ports } = generateBoard();
    const desertHex = Object.values(hexes).find((h) => h.terrain === TerrainType.Desert);
    const G = createMockGameState({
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

    return { G, ctx };
}

function createGameplayFixture(
    currentPlayer = '0',
    stage: GameStage = STAGES.ACTING
): { G: GameState; ctx: GameContext } {
    const { hexes, ports } = generateBoard();
    const desertHex = Object.values(hexes).find((h) => h.terrain === TerrainType.Desert);
    const G = createMockGameState({
        board: { hexes, ports, vertices: {}, edges: {} },
        players: {
            '0': createTestPlayer('0', {
                victoryPoints: 2,
                resources: { wood: 4, brick: 4, wheat: 4, sheep: 4, ore: 4 },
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
        turn: 5,
        phase: PHASES.GAMEPLAY,
        stagesByPlayer: { [currentPlayer]: stage },
        numPlayers: 2,
        gameover: null,
    };

    return { G, ctx };
}

describe('BotCoach Catan Search Integration', () => {
    describe('1. Candidate Ranking Contract', () => {
        it('ranks search candidates by visit count descending, breaking ties by mean value descending', () => {
            const unsorted: SearchCandidate<CatanSearchAction>[] = [
                { action: { move: 'endTurn', args: [] }, visits: 2, value: 0.9 },
                { action: { move: 'buildRoad', args: ['e1'] }, visits: 10, value: 0.4 },
                { action: { move: 'buildSettlement', args: ['v1'] }, visits: 10, value: 0.7 },
                { action: { move: 'buildCity', args: ['v2'] }, visits: 5, value: 0.8 },
            ];

            const ranked = rankSearchCandidates(unsorted);

            expect(ranked.map((c) => c.action.move)).toEqual([
                'buildSettlement',
                'buildRoad',
                'buildCity',
                'endTurn',
            ]);
            // Original array is not mutated
            expect(unsorted[0].action.move).toBe('endTurn');
        });

        it('applySearchRanking orders filtered GameActions by best-first candidate stats, not expansion order', () => {
            const moves: GameAction[] = [
                { move: 'endTurn', args: [] },
                { move: 'buildRoad', args: ['e1'] },
                { move: 'buildSettlement', args: ['v1'] },
            ];

            const candidates: SearchCandidate<CatanSearchAction>[] = [
                { action: { move: 'endTurn', args: [] }, visits: 1, value: 0.2 },
                { action: { move: 'buildSettlement', args: ['v1'] }, visits: 12, value: 0.75 },
                { action: { move: 'buildRoad', args: ['e1'] }, visits: 5, value: 0.5 },
            ];

            const reordered = applySearchRanking(moves, candidates);

            expect(reordered.map((m) => ('payload' in m ? m.payload.type : m.move))).toEqual([
                'buildSettlement',
                'buildRoad',
                'endTurn',
            ]);
        });
    });

    describe('2. Unmocked Lifecycle & Search Diagnostics Coverage', () => {
        it('recommends a legal setup settlement action with sorted candidates and full SearchResult diagnostics', () => {
            const { G, ctx } = createSetupFixture('0');
            const botCoach = new BotCoach(G, new Coach(G), BALANCED_PROFILE, {
                iterations: 12,
                maxDepth: 4,
                seed: 'setup-rec-seed',
            });

            const rec = botCoach.getRecommendation('0', ctx);

            expect(rec.action).not.toBeNull();
            expect(rec.action?.move).toBe('placeSettlement');
            expect(rec.result.action).toEqual(rec.action);
            expect(rec.result.rootPlayer).toBe('0');
            expect(rec.result.iterations).toBe(12);
            expect(rec.result.rootVisits).toBe(12);
            expect(rec.result.seed).toBe('setup-rec-seed');
            expect(rec.result.candidates.length).toBeGreaterThan(0);
            expect(rec.explanation).toContain('placeSettlement');

            // Verify candidates are sorted best-first
            for (let i = 1; i < rec.result.candidates.length; i++) {
                const prev = rec.result.candidates[i - 1];
                const curr = rec.result.candidates[i];
                expect(
                    prev.visits > curr.visits ||
                        (prev.visits === curr.visits && prev.value >= curr.value)
                ).toBe(true);
            }
        });

        it('handles gameplay rolling, acting, and robber stages with legal recommendations', () => {
            const rolling = createGameplayFixture('0', STAGES.ROLLING);
            const rollingRec = new BotCoach(rolling.G, new Coach(rolling.G)).getRecommendation('0', rolling.ctx, {
                iterations: 8,
                maxDepth: 4,
                seed: 'rolling-seed',
            });
            expect(rollingRec.action).not.toBeNull();
            expect(['rollDice', 'resolveRoll']).toContain(rollingRec.action?.move);

            const acting = createGameplayFixture('0', STAGES.ACTING);
            const actingRec = new BotCoach(acting.G, new Coach(acting.G)).getRecommendation('0', acting.ctx, {
                iterations: 8,
                maxDepth: 4,
                seed: 'acting-seed',
            });
            expect(actingRec.action).not.toBeNull();
            const legalActingMoves = enumerate(acting.G, acting.ctx, '0').map((m) =>
                'payload' in m ? m.payload.type : m.move
            );
            expect(legalActingMoves).toContain(actingRec.action?.move);

            const robber = createGameplayFixture('0', STAGES.ROBBER);
            const robberRec = new BotCoach(robber.G, new Coach(robber.G)).getRecommendation('0', robber.ctx, {
                iterations: 8,
                maxDepth: 4,
                seed: 'robber-seed',
            });
            expect(robberRec.action).not.toBeNull();
            expect(robberRec.action?.move).toBe('dismissRobber');
        });

        it('does not invent recommendations for inactive players or terminal states', () => {
            const { G, ctx } = createSetupFixture('1');
            const botCoach = new BotCoach(G, new Coach(G));

            const inactiveRec = botCoach.getRecommendation('0', ctx, { iterations: 10, seed: 'inactive' });
            expect(inactiveRec.action).toBeNull();
            expect(inactiveRec.result.iterations).toBe(0);
            expect(inactiveRec.result.rootVisits).toBe(0);
            expect(inactiveRec.result.candidates).toEqual([]);
            expect(inactiveRec.explanation).toContain('No action recommended');

            const terminalCtx: GameContext = {
                ...ctx,
                currentPlayer: '0',
                phase: PHASES.GAMEPLAY,
                stagesByPlayer: {},
                gameover: { winner: '0' },
            };
            const terminalRec = botCoach.getRecommendation('0', terminalCtx, { iterations: 10 });
            expect(terminalRec.action).toBeNull();
            expect(terminalRec.result.candidates).toEqual([]);
            expect(terminalRec.explanation).toContain('No action recommended');
        });
    });

    describe('3. Determinism, Search Limits & Immutability', () => {
        it('produces identical recommendations and candidate statistics for a fixed seed', () => {
            const { G, ctx } = createGameplayFixture('0', STAGES.ACTING);
            const coachA = new BotCoach(G, new Coach(G));
            const coachB = new BotCoach(G, new Coach(G));

            const recA = coachA.getRecommendation('0', ctx, {
                iterations: 15,
                maxDepth: 5,
                seed: 'deterministic-seed',
            });
            const recB = coachB.getRecommendation('0', ctx, {
                iterations: 15,
                maxDepth: 5,
                seed: 'deterministic-seed',
            });

            expect(recA.action).toEqual(recB.action);
            expect(recA.explanation).toEqual(recB.explanation);
            expect(recA.result.candidates).toEqual(recB.result.candidates);
        });

        it('respects search budget overrides and does not mutate input state', () => {
            const { G, ctx } = createSetupFixture('0');
            const before = JSON.stringify({ G, ctx });

            const botCoach = new BotCoach(G, new Coach(G), BALANCED_PROFILE, {
                iterations: 50,
                maxDepth: 10,
            });
            const rec = botCoach.getRecommendation('0', ctx, {
                iterations: 7,
                maxDepth: 3,
                seed: 'budget-seed',
            });

            expect(rec.result.iterations).toBe(7);
            expect(rec.result.rootVisits).toBe(7);
            expect(JSON.stringify({ G, ctx })).toBe(before);
        });

        it('optionally refines filterOptimalMoves using search ranking when enabled', () => {
            const { G, ctx } = createGameplayFixture('0', STAGES.ACTING);
            const legalMoves = enumerate(G, ctx, '0');
            const botCoach = new BotCoach(G, new Coach(G), BALANCED_PROFILE, {
                iterations: 15,
                maxDepth: 4,
                seed: 'filter-rank-seed',
                useSearchRanking: true,
            });

            const rankedMoves = botCoach.filterOptimalMoves(legalMoves, '0', ctx);
            expect(rankedMoves.length).toBeGreaterThan(0);

            const rec = botCoach.getRecommendation('0', ctx);
            expect(rec.result.candidates.length).toBeGreaterThan(0);
            expect(rankedMoves[0]).toEqual(rec.result.candidates[0].action);
        });
    });
});
