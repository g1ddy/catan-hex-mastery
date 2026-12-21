import { Bot, Ctx } from './boardgame';
import type { GameState } from '../../game/core/types';
import { toGameContext } from './boardgameMoves';
import { CatanMCTSBot, type CatanMCTSBotConfig } from '../../bots/CatanMCTSBot';
import {
    AGGRESSIVE_MCTS_PROFILE,
    BALANCED_MCTS_PROFILE,
    DEFENSIVE_MCTS_PROFILE,
    EXPANSIVE_MCTS_PROFILE,
    type MctsBotProfile,
} from '../../bots/profiles/MctsBotProfile';

/**
 * Thin runtime adapter exposing the framework-neutral CatanMCTSBot
 * to boardgame.io's Bot architecture while runtime migration (#470) is in progress.
 */
export class CatanMCTSRuntimeAdapter extends Bot {
    private readonly innerBot: CatanMCTSBot;

    constructor(config: Record<string, any> = {}, profile?: MctsBotProfile) {
        super({ enumerate: () => [], ...config });
        const botConfig: CatanMCTSBotConfig = profile
            ? { ...(config as CatanMCTSBotConfig), profile }
            : (config as CatanMCTSBotConfig);
        this.innerBot = new CatanMCTSBot(botConfig);
    }

    async play(state: { G: GameState; ctx: Ctx }, playerID: string): Promise<any> {
        const context = toGameContext(state.ctx);
        return this.innerBot.play({ G: state.G, ctx: context }, playerID);
    }
}

export class BalancedMCTSBot extends CatanMCTSRuntimeAdapter {
    constructor(config: Record<string, any> = {}) {
        super(config, BALANCED_MCTS_PROFILE);
    }
}

export class AggressiveMCTSBot extends CatanMCTSRuntimeAdapter {
    constructor(config: Record<string, any> = {}) {
        super(config, AGGRESSIVE_MCTS_PROFILE);
    }
}

export class DefensiveMCTSBot extends CatanMCTSRuntimeAdapter {
    constructor(config: Record<string, any> = {}) {
        super(config, DEFENSIVE_MCTS_PROFILE);
    }
}

export class ExpansiveMCTSBot extends CatanMCTSRuntimeAdapter {
    constructor(config: Record<string, any> = {}) {
        super(config, EXPANSIVE_MCTS_PROFILE);
    }
}
