/**
 * @jest-environment jsdom
 */
import { Client, Local, type Ctx } from '../adapters/runtime/boardgame';
import { toGameContext } from '../adapters/runtime/boardgameMoves';
import { CatanGame } from './Game';
import { CatanBot } from '../bots/CatanBot';
import { GameState } from './core/types';

interface SimulationState {
    G: GameState;
    ctx: Ctx;
}

describe('Game Simulation with CatanBot', () => {
  it('should run a 2-player game without crashing', async () => {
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

    const bots = {
      '0': new CatanBot({ seed: 'sim-p0' }),
      '1': new CatanBot({ seed: 'sim-p1' }),
    };

    const MAX_STEPS = 100;
    let steps = 0;

    const getState = (): SimulationState | undefined => client0.getState() as unknown as SimulationState | undefined;

    while (getState() && !getState()?.ctx.gameover && steps < MAX_STEPS) {
      const state = getState();
      if (!state) break;

      const ctx = toGameContext(state.ctx);
      const playerID = ctx.currentPlayer;
      const bot = bots[playerID as keyof typeof bots];
      if (!bot) break;

      const decision = bot.chooseMove({ G: state.G, ctx, playerID });
      if (!decision) break;

      const client = playerID === '0' ? client0 : client1;
      const moveFn = client.moves[decision.action.move];
      if (!moveFn) {
        throw new Error(`Bot ${playerID} tried invalid move: ${decision.action.move}`);
      }
      moveFn(...decision.action.args);
      steps++;
    }

    expect(steps).toBeGreaterThan(0);
    client0.stop();
    client1.stop();
  }, 60000);
});
