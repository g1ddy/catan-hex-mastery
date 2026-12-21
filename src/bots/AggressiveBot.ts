import { CatanBot, type CatanBotConfig } from './CatanBot';
import { AGGRESSIVE_PROFILE } from './profiles/BotProfile';

export class AggressiveBot extends CatanBot {
    constructor(config: CatanBotConfig = {}) {
        super(config, AGGRESSIVE_PROFILE);
    }
}
