import { GameControls } from './components/GameControls';
import { GameStatusBanner } from './components/GameStatusBanner';
import { PlayerPanel } from './components/PlayerPanel';
import { GameNotification } from './components/GameNotification';

export const HUDLayer = {
    Controls: GameControls,
    Banner: GameStatusBanner,
    PlayerPanel: PlayerPanel,
    Notification: GameNotification
};
