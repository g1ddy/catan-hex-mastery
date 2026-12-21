import { CatanBot, type CatanBotConfig } from './CatanBot';
import { DEFENSIVE_PROFILE } from './profiles/BotProfile';

export class DefensiveBot extends CatanBot {
    constructor(config: CatanBotConfig = {}) {
        super(config, DEFENSIVE_PROFILE);
    }
}
