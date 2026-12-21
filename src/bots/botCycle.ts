import { BalancedBot } from './BalancedBot';
import { AggressiveBot } from './AggressiveBot';
import { DefensiveBot } from './DefensiveBot';
import { ExpansiveBot } from './ExpansiveBot';
import {
    AggressiveMCTSBot,
    BalancedMCTSBot,
    DefensiveMCTSBot,
    ExpansiveMCTSBot,
} from '../adapters/runtime/CatanMCTSBot';
import { RandomBot, Bot } from '../adapters/runtime/boardgame';

export type BotTier = 'fast' | 'deep';
export type BotPresetId = 'fast' | 'deep' | 'mixed';

export interface BotPoolEntry {
    readonly id: string;
    readonly class: typeof Bot;
    readonly name: string;
    readonly tier: BotTier;
}

export interface BotPresetConfig {
    readonly id: BotPresetId;
    readonly label: string;
    readonly description: string;
    readonly pool: readonly BotPoolEntry[];
}

export const FAST_BOT_POOL: readonly BotPoolEntry[] = Object.freeze([
    { id: 'balanced', class: BalancedBot, name: 'Balanced', tier: 'fast' },
    { id: 'aggressive', class: AggressiveBot, name: 'Aggressive Bot', tier: 'fast' },
    { id: 'defensive', class: DefensiveBot, name: 'Defensive Bot', tier: 'fast' },
    { id: 'expansive', class: ExpansiveBot, name: 'Expansive Bot', tier: 'fast' },
]);

export const DEEP_BOT_POOL: readonly BotPoolEntry[] = Object.freeze([
    { id: 'balanced-mcts', class: BalancedMCTSBot, name: 'Balanced (MCTS)', tier: 'deep' },
    { id: 'aggressive-mcts', class: AggressiveMCTSBot, name: 'Aggressive (MCTS)', tier: 'deep' },
    { id: 'defensive-mcts', class: DefensiveMCTSBot, name: 'Defensive (MCTS)', tier: 'deep' },
    { id: 'expansive-mcts', class: ExpansiveMCTSBot, name: 'Expansive (MCTS)', tier: 'deep' },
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

export const BOT_CYCLE: Array<{ class: typeof Bot; name: string }> = [
    ...FAST_BOT_POOL,
    ...DEEP_BOT_POOL,
    { class: RandomBot, name: 'Random Bot' },
];

export const BOT_SCENARIOS: Record<string, Array<{ class: typeof Bot; name: string }>> = {
    'fast-autoplay': [
        FAST_BOT_POOL[0],
        FAST_BOT_POOL[1],
        FAST_BOT_POOL[2],
    ],
};
