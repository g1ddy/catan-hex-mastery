import { CatanBot, type CatanBotConfig } from './CatanBot';
import { EXPANSIVE_PROFILE } from './profiles/BotProfile';

export class ExpansiveBot extends CatanBot {
    constructor(config: CatanBotConfig = {}) {
        super(config, EXPANSIVE_PROFILE);
    }
}
