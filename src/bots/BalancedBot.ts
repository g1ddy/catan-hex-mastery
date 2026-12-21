import { CatanBot, type CatanBotConfig } from './CatanBot';
import { BALANCED_PROFILE } from './profiles/BotProfile';

export class BalancedBot extends CatanBot {
    constructor(config: CatanBotConfig = {}) {
        super(config, BALANCED_PROFILE);
    }
}
