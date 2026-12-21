import { CatanBot } from './CatanBot';
import type { GameContext, GameState } from '../game/core/types';
import { PHASES, STAGES } from '../game/core/constants';

describe('CatanBot (CatanPlayerBot)', () => {
    let G: GameState;
    let ctx: GameContext;

    beforeEach(() => {
        G = {
            players: {
                '0': {
                    id: '0',
                    resources: { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 },
                    settlements: [],
                    roads: [],
                    victoryPoints: 0,
                    color: 'red',
                    name: 'P1',
                },
                '1': {
                    id: '1',
                    resources: { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 },
                    settlements: [],
                    roads: [],
                    victoryPoints: 0,
                    color: 'blue',
                    name: 'P2',
                },
            },
        } as unknown as GameState;

        ctx = {
            currentPlayer: '0',
            numPlayers: 2,
            turn: 1,
            phase: PHASES.GAMEPLAY,
            stagesByPlayer: { '0': STAGES.ROLLING },
            gameover: null,
        };
    });

    test('returns null when called for an inactive player or terminal game', () => {
        const mockEnumerate = jest.fn().mockReturnValue([{ move: 'rollDice', args: [] }]);
        const bot = new CatanBot({ enumerate: mockEnumerate });

        expect(bot.chooseMove({ G, ctx, playerID: '1' })).toBeNull();
        expect(mockEnumerate).not.toHaveBeenCalled();

        const terminalCtx: GameContext = { ...ctx, gameover: { winner: '0' } };
        expect(bot.chooseMove({ G, ctx: terminalCtx, playerID: '0' })).toBeNull();
        expect(mockEnumerate).not.toHaveBeenCalled();
    });

    test('calls enumerate with Catan GameContext and returns a domain BotMove decision', () => {
        const mockEnumerate = jest.fn().mockReturnValue([{ move: 'rollDice', args: [] }]);
        const bot = new CatanBot({ enumerate: mockEnumerate });

        const decision = bot.chooseMove({ G, ctx, playerID: '0' });

        expect(decision).not.toBeNull();
        expect(decision?.action).toEqual({ move: 'rollDice', args: [] });
        expect(decision?.metadata?.message).toBe('CatanBot (Balanced)');
        expect(mockEnumerate).toHaveBeenCalledWith(G, ctx, '0');
    });

    test('produces repeatable decisions when configured with a fixed seed', () => {
        const moves = [
            { move: 'buildRoad' as const, args: ['e1'] as [string] },
            { move: 'buildRoad' as const, args: ['e2'] as [string] },
            { move: 'buildRoad' as const, args: ['e3'] as [string] },
        ];
        const mockEnumerate = jest.fn().mockReturnValue(moves);

        const botA = new CatanBot({ enumerate: mockEnumerate, seed: 'fixed-seed' });
        const botB = new CatanBot({ enumerate: mockEnumerate, seed: 'fixed-seed' });

        const actingCtx: GameContext = {
            ...ctx,
            stagesByPlayer: { '0': STAGES.ACTING },
        };

        // Repeat several draws to confirm identical sequence
        const seqA = Array.from({ length: 5 }, () => botA.chooseMove({ G, ctx: actingCtx, playerID: '0' }));
        const seqB = Array.from({ length: 5 }, () => botB.chooseMove({ G, ctx: actingCtx, playerID: '0' }));
        expect(seqA).toEqual(seqB);
    });
});
