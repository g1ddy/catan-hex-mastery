import { useState, useMemo } from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { GameClient } from '../GameClient';
import {
  BOT_CYCLE,
  BOT_SCENARIOS,
  DEFAULT_BOT_PRESET,
  isBotPresetId,
  selectBotsForPreset,
  type BotPoolEntry,
} from '../bots/botCycle';
import type { CatanBotFactory } from '../bots/CatanPlayerBot';

export { BOT_CYCLE };

const MATCH_ID_REGEX = /^[a-zA-Z0-9-]+$/;

function getQueryParam(locationSearch: string, key: string): string | null {
  return new URLSearchParams(locationSearch).get(key) ?? new URLSearchParams(window.location.search).get(key);
}

function resolveSeatBotConfigs(
  locationSearch: string,
  stateBotPreset: unknown,
  numBots: number
): BotPoolEntry[] {
  const scenarioKey = getQueryParam(locationSearch, 'bot_scenario');
  if (scenarioKey && Object.prototype.hasOwnProperty.call(BOT_SCENARIOS, scenarioKey)) {
    // eslint-disable-next-line security/detect-object-injection
    const scenario = BOT_SCENARIOS[scenarioKey];
    return Array.from({ length: numBots }, (_, idx) => scenario[idx % scenario.length]);
  }

  const rawPreset = typeof stateBotPreset === 'string'
    ? stateBotPreset
    : getQueryParam(locationSearch, 'bot_preset');
  const preset = isBotPresetId(rawPreset) ? rawPreset : DEFAULT_BOT_PRESET;
  return selectBotsForPreset(preset, numBots);
}

interface GameRouteState {
  numPlayers?: number;
  mode?: 'local' | 'singleplayer';
  matchID?: string;
  numBots?: number;
  botPreset?: string;
}

function parseGameRouteState(state: unknown) {
  const routeState = (state ?? {}) as GameRouteState;
  const rawMatchID = routeState.matchID || 'default';
  return {
    numPlayers: routeState.numPlayers,
    mode: routeState.mode || 'local',
    matchID: MATCH_ID_REGEX.test(rawMatchID) ? rawMatchID : 'default',
    numBots: Number(routeState.numBots) || 0,
    stateBotPreset: routeState.botPreset,
  };
}

export function GamePage() {
  const location = useLocation();
  const { numPlayers, mode, matchID, numBots, stateBotPreset } = parseGameRouteState(location.state);

  // Determine initial playerID
  // If ALL players are bots, start as spectator (null).
  // Otherwise default to '0'.
  const initialPlayerID = numBots === numPlayers ? null : '0';

  const [playerID, setPlayerID] = useState<string | null>(initialPlayerID);

  // Construct explicit bots map for GameClient based on numBots
  // Bots fill seats starting from the last player index backwards.
  const { bots, botNames } = useMemo(() => {
    if (!numBots || numBots <= 0 || !numPlayers) {
      return { bots: undefined, botNames: undefined };
    }

    const botsResult: Record<string, CatanBotFactory> = {};
    const botNamesResult: Record<string, string> = {};
    const startBotIndex = numPlayers - numBots;
    const selectedConfigs = resolveSeatBotConfigs(location.search, stateBotPreset, numBots);

    selectedConfigs.forEach((botConfig, botTypeIndex) => {
      const seatKey = (startBotIndex + botTypeIndex).toString();
      botsResult[seatKey] = botConfig.createBot;
      botNamesResult[seatKey] = botConfig.name;
    });

    return { bots: botsResult, botNames: botNamesResult };
  }, [location.search, matchID, numBots, numPlayers, stateBotPreset]);

  const setupData = useMemo(() => ({ botNames }), [botNames]);

  if (!numPlayers) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="game-page">
      <GameClient
        numPlayers={numPlayers}
        matchID={matchID}
        playerID={playerID}
        onPlayerChange={(id) => setPlayerID(id)}
        mode={mode}
        bots={bots}
        setupData={setupData}
      />
    </div>
  );
}
