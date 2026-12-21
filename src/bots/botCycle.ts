import { BalancedBot } from './BalancedBot';
import { AggressiveBot } from './AggressiveBot';
import { DefensiveBot } from './DefensiveBot';
import { ExpansiveBot } from './ExpansiveBot';
import { CatanMCTSBot } from './CatanMCTSBot';
import { RandomCatanBot } from './RandomBot';
import {
    AGGRESSIVE_MCTS_PROFILE,
    BALANCED_MCTS_PROFILE,
    DEFENSIVE_MCTS_PROFILE,
    EXPANSIVE_MCTS_PROFILE,
} from './profiles/MctsBotProfile';
import type { CatanBotFactory } from './CatanPlayerBot';

export type BotTier = 'fast' | 'deep';
export type BotPresetId = 'fast' | 'deep' | 'mixed';

export interface BotPoolEntry {
    readonly id: string;
    readonly name: string;
    readonly tier: BotTier;
    readonly createBot: CatanBotFactory;
}

export interface BotPresetConfig {
    readonly id: BotPresetId;
    readonly label: string;
    readonly description: string;
    readonly pool: readonly BotPoolEntry[];
}

export const FAST_BOT_POOL: readonly BotPoolEntry[] = Object.freeze([
    { id: 'balanced', name: 'Balanced', tier: 'fast', createBot: (config) => new BalancedBot(config) },
    { id: 'aggressive', name: 'Aggressive Bot', tier: 'fast', createBot: (config) => new AggressiveBot(config) },
    { id: 'defensive', name: 'Defensive Bot', tier: 'fast', createBot: (config) => new DefensiveBot(config) },
    { id: 'expansive', name: 'Expansive Bot', tier: 'fast', createBot: (config) => new ExpansiveBot(config) },
]);

export const DEEP_BOT_POOL: readonly BotPoolEntry[] = Object.freeze([
    {
        id: 'balanced-mcts',
        name: 'Balanced (MCTS)',
        tier: 'deep',
        createBot: (config) => new CatanMCTSBot({ ...config, profile: BALANCED_MCTS_PROFILE }),
    },
    {
        id: 'aggressive-mcts',
        name: 'Aggressive (MCTS)',
        tier: 'deep',
        createBot: (config) => new CatanMCTSBot({ ...config, profile: AGGRESSIVE_MCTS_PROFILE }),
    },
    {
        id: 'defensive-mcts',
        name: 'Defensive (MCTS)',
        tier: 'deep',
        createBot: (config) => new CatanMCTSBot({ ...config, profile: DEFENSIVE_MCTS_PROFILE }),
    },
    {
        id: 'expansive-mcts',
        name: 'Expansive (MCTS)',
        tier: 'deep',
        createBot: (config) => new CatanMCTSBot({ ...config, profile: EXPANSIVE_MCTS_PROFILE }),
    },
]);

export const MIXED_BOT_POOL: readonly BotPoolEntry[] = Object.freeze([
    ...FAST_BOT_POOL,
    ...DEEP_BOT_POOL,
]);

export const BOT_PRESETS: Readonly<Record<BotPresetId, BotPresetConfig>> = Object.freeze({
    fast: {
        id: 'fast',
        label: 'Fast',
        description: 'Random heuristic bots (Balanced, Aggressive, Defensive, Expansive).',
        pool: FAST_BOT_POOL,
    },
    deep: {
        id: 'deep',
        label: 'Deep (MCTS)',
        description: 'Random MCTS counterpart bots (Balanced, Aggressive, Defensive, Expansive).',
        pool: DEEP_BOT_POOL,
    },
    mixed: {
        id: 'mixed',
        label: 'Mixed',
        description: 'Random bots drawn from both Fast heuristic and Deep MCTS pools.',
        pool: MIXED_BOT_POOL,
    },
});

export const BOT_PRESET_LIST: readonly BotPresetConfig[] = Object.freeze([
    BOT_PRESETS.fast,
    BOT_PRESETS.deep,
    BOT_PRESETS.mixed,
]);

export const DEFAULT_BOT_PRESET: BotPresetId = 'mixed';

export function isBotPresetId(value: string | null | undefined): value is BotPresetId {
    return value === 'fast' || value === 'deep' || value === 'mixed';
}

function shufflePool(pool: readonly BotPoolEntry[], randomFn: () => number): BotPoolEntry[] {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(randomFn() * (i + 1));
        // eslint-disable-next-line security/detect-object-injection
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

/**
 * Randomly selects `count` bots from the preset's pool without replacement while possible.
 */
export function selectBotsForPreset(
    preset: BotPresetId,
    count: number,
    randomFn: () => number = Math.random
): BotPoolEntry[] {
    if (count <= 0) {
        return [];
    }

    // eslint-disable-next-line security/detect-object-injection
    const pool = BOT_PRESETS[preset].pool;
    const selected: BotPoolEntry[] = [];

    while (selected.length < count) {
        const shuffled = shufflePool(pool, randomFn);
        const remaining = count - selected.length;
        selected.push(...shuffled.slice(0, remaining));
    }

    return selected;
}

export const RANDOM_BOT_ENTRY: BotPoolEntry = Object.freeze<BotPoolEntry>({
    id: 'random',
    name: 'Random Bot',
    tier: 'fast',
    createBot: (config) => new RandomCatanBot(config),
});

export const BOT_CYCLE: readonly BotPoolEntry[] = Object.freeze([
    ...FAST_BOT_POOL,
    ...DEEP_BOT_POOL,
    RANDOM_BOT_ENTRY,
]);

export const BOT_SCENARIOS: Readonly<Record<string, readonly BotPoolEntry[]>> = Object.freeze({
    'fast-autoplay': [
        FAST_BOT_POOL[0],
        FAST_BOT_POOL[1],
        FAST_BOT_POOL[2],
    ],
});
