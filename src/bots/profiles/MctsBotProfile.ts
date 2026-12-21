import type { CatanEvaluatorWeights } from '../../game/ai/catan/CatanEvaluator';

export type MctsStrategyId = 'balanced' | 'aggressive' | 'defensive' | 'expansive';

export interface MctsBotProfile {
    readonly id: MctsStrategyId;
    readonly name: string;
    readonly description: string;
    readonly evaluatorWeights: Readonly<Partial<CatanEvaluatorWeights>>;
    readonly rolloutWeights?: Readonly<Partial<Record<string, number>>>;
}

export const BALANCED_MCTS_PROFILE: MctsBotProfile = Object.freeze({
    id: 'balanced',
    name: 'Balanced (MCTS)',
    description: 'MCTS engine combining victory points, cities, settlements, resource diversity, and ports.',
    evaluatorWeights: Object.freeze({
        victoryPoints: 10,
        productionPips: 2.5,
        resourceDiversity: 3,
        synergyOreWheat: 6,
        synergyWoodBrick: 5,
        cities: 10,
        settlements: 3,
        roadLength: 1,
        settlementSpots: 1.5,
        ports: 2,
        productionAdvantage: 1,
    }),
});

export const AGGRESSIVE_MCTS_PROFILE: MctsBotProfile = Object.freeze({
    id: 'aggressive',
    name: 'Aggressive (MCTS)',
    description: 'MCTS counterpart focused on production lead, road expansion, and pressuring opponents.',
    evaluatorWeights: Object.freeze({
        victoryPoints: 10,
        productionPips: 2,
        resourceDiversity: 2,
        synergyOreWheat: 4,
        synergyWoodBrick: 8,
        cities: 7,
        settlements: 4.5,
        roadLength: 2.5,
        settlementSpots: 2.5,
        ports: 1.5,
        productionAdvantage: 3,
    }),
    rolloutWeights: Object.freeze({
        buildSettlement: 12,
        buildRoad: 6,
        dismissRobber: 9,
    }),
});

export const DEFENSIVE_MCTS_PROFILE: MctsBotProfile = Object.freeze({
    id: 'defensive',
    name: 'Defensive (MCTS)',
    description: 'MCTS counterpart focused on vertical growth (cities, ore/wheat synergy, diversity, and ports).',
    evaluatorWeights: Object.freeze({
        victoryPoints: 10,
        productionPips: 3,
        resourceDiversity: 4.5,
        synergyOreWheat: 10,
        synergyWoodBrick: 2,
        cities: 16,
        settlements: 2,
        roadLength: 0.5,
        settlementSpots: 0.5,
        ports: 3,
        productionAdvantage: 0.5,
    }),
    rolloutWeights: Object.freeze({
        buildCity: 16,
        tradeBank: 4,
        buildRoad: 1.5,
    }),
});

export const EXPANSIVE_MCTS_PROFILE: MctsBotProfile = Object.freeze({
    id: 'expansive',
    name: 'Expansive (MCTS)',
    description: 'MCTS counterpart focused on rapid territory grab via roads, settlements, and open spots.',
    evaluatorWeights: Object.freeze({
        victoryPoints: 10,
        productionPips: 2,
        resourceDiversity: 2.5,
        synergyOreWheat: 3,
        synergyWoodBrick: 9,
        cities: 5,
        settlements: 6,
        roadLength: 3.5,
        settlementSpots: 4,
        ports: 2.5,
        productionAdvantage: 1.5,
    }),
    rolloutWeights: Object.freeze({
        buildSettlement: 14,
        buildRoad: 7,
        placeRoad: 5,
    }),
});

export const MCTS_BOT_PROFILES: readonly MctsBotProfile[] = Object.freeze([
    BALANCED_MCTS_PROFILE,
    AGGRESSIVE_MCTS_PROFILE,
    DEFENSIVE_MCTS_PROFILE,
    EXPANSIVE_MCTS_PROFILE,
]);

export const MCTS_PROFILE_BY_ID: Readonly<Record<MctsStrategyId, MctsBotProfile>> = Object.freeze({
    balanced: BALANCED_MCTS_PROFILE,
    aggressive: AGGRESSIVE_MCTS_PROFILE,
    defensive: DEFENSIVE_MCTS_PROFILE,
    expansive: EXPANSIVE_MCTS_PROFILE,
});
