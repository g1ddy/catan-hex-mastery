import { RandomCatanBot } from './RandomBot';
import { createMockGameState, createTestPlayer } from '../game/testUtils';
import { generateBoard } from '../game/generation/boardGen';
import { PHASES, STAGES } from '../game/core/constants';
import { TerrainType, type GameContext } from '../game/core/types';
import { enumerate } from '../game/rules/enumerator';

function createSetupFixture(currentPlayer = '0') {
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

describe('RandomCatanBot', () => {
    it('returns a legal domain BotMove for the active player', () => {
        const { G, ctx } = createSetupFixture('0');
        const bot = new RandomCatanBot({ seed: 'random-seed-1' });
        const legalMoves = enumerate(G, ctx, '0');

        const decision = bot.chooseMove({ G, ctx, playerID: '0' });

        expect(decision).not.toBeNull();
        expect(legalMoves).toContainEqual(decision?.action);
        expect(decision?.metadata?.message).toBe('Random Bot');
    });

    it('returns null for inactive players or terminal games', () => {
        const { G, ctx } = createSetupFixture('0');
        const bot = new RandomCatanBot({ seed: 'random-seed-2' });

        expect(bot.chooseMove({ G, ctx, playerID: '1' })).toBeNull();
        expect(
            bot.chooseMove({ G, ctx: { ...ctx, gameover: { winner: '0' } }, playerID: '0' })
        ).toBeNull();
    });

    it('produces identical move sequences for the same seed', () => {
        const { G, ctx } = createSetupFixture('0');
        const botA = new RandomCatanBot({ seed: 'repeatable-random' });
        const botB = new RandomCatanBot({ seed: 'repeatable-random' });

        const picksA = Array.from({ length: 5 }, () => botA.chooseMove({ G, ctx, playerID: '0' }));
        const picksB = Array.from({ length: 5 }, () => botB.chooseMove({ G, ctx, playerID: '0' }));

        expect(picksA).toEqual(picksB);
    });
});
