import { Bot } from './boardgame';
import { toBoardgameBotClass, toBoardgameBotsMap } from './boardgameBotAdapter';
import { DEEP_BOT_POOL, FAST_BOT_POOL, RANDOM_BOT_ENTRY } from '../../bots/botCycle';
import { createMockGameState, createTestPlayer } from '../../game/testUtils';
import { generateBoard } from '../../game/generation/boardGen';
import { PHASES, STAGES } from '../../game/core/constants';
import { TerrainType } from '../../game/core/types';

function createRuntimeSetupState(currentPlayer = '0') {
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

    const ctx: any = {
        currentPlayer,
        turn: 1,
        phase: PHASES.SETUP,
        activePlayers: { [currentPlayer]: STAGES.PLACE_SETTLEMENT },
        numPlayers: 2,
        gameover: null,
    };

    return { G, ctx };
}

describe('boardgameBotAdapter', () => {
    it('adapts fast, deep MCTS, and random CatanPlayerBot factories into boardgame.io Bot classes', async () => {
        const entries = [FAST_BOT_POOL[0], DEEP_BOT_POOL[0], RANDOM_BOT_ENTRY];
        const state = createRuntimeSetupState('0') as any;

        for (const entry of entries) {
            const BotClass = toBoardgameBotClass(entry.createBot);
            const instance = new BotClass({ seed: `adapter-${entry.id}` });

            expect(instance).toBeInstanceOf(Bot);
            const result = await instance.play(state, '0');
            expect(result?.action?.type).toBe('MAKE_MOVE');
            expect(result?.action?.payload?.type).toBe('placeSettlement');
            expect(result?.action?.payload?.playerID).toBe('0');
        }
    });

    it('adapts a seat-to-factory map via toBoardgameBotsMap and returns undefined for inactive players', async () => {
        const adaptedMap = toBoardgameBotsMap({
            '0': FAST_BOT_POOL[0].createBot,
            '1': DEEP_BOT_POOL[1].createBot,
        });
        const state = createRuntimeSetupState('0') as any;

        const bot0 = new adaptedMap['0']({ seed: 'seat-0' });
        const bot1 = new adaptedMap['1']({ seed: 'seat-1' });

        expect(await bot0.play(state, '0')).toBeDefined();
        expect(await bot1.play(state, '1')).toBeUndefined();
    });
});
