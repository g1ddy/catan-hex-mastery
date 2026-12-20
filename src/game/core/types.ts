import type { GamePhase, GameStage } from './constants';

export interface CubeCoordinates {
  q: number;
  r: number;
  s: number;
}

export enum TerrainType {
  Forest = 'Forest',
  Hills = 'Hills',
  Pasture = 'Pasture',
  Fields = 'Fields',
  Mountains = 'Mountains',
  Desert = 'Desert',
  Sea = 'Sea'
}


export interface Hex {
  id: string;
  coords: CubeCoordinates;
  terrain: TerrainType;
  tokenValue: number | null;
}

export interface Resources {
  wood: number;
  brick: number;
  sheep: number;
  wheat: number;
  ore: number;
}

export type PortType = '3:1' | keyof Resources;

export interface Port {
  type: PortType;
  edgeId: string;
  vertices: string[]; // The two vertex IDs that have access to this port
}

export interface Player {
  id: string;
  name: string;
  color: string;
  resources: Resources;
  settlements: string[]; // Array of vertex IDs
  roads: string[];      // Array of edge IDs
  victoryPoints: number;
}

export interface SetupPhaseState {
  activeRound: 1 | 2;
}

export interface Vertex {
  owner: string;
  type: 'settlement' | 'city';
}

export interface Edge {
  owner: string;
}

export interface BoardState {
  hexes: Record<string, Hex>;
  ports: Record<string, Port>;
  vertices: Record<string, Vertex>;
  edges: Record<string, Edge>;
}

export interface BoardStats {
  totalPips: Record<string, number>; // Resource -> Total Pips
  fairnessScore: number; // 0-100
  warnings: string[];
}

export enum RollStatus {
  IDLE = 'idle',
  ROLLING = 'rolling',
  RESOLVED = 'resolved'
}

export interface ProductionEvent {
  type: 'production';
  rewards: Record<string, Partial<Resources>>;
  rollValue: number;
}

export interface RobberEvent {
  type: 'robber';
  thief: string;
  victim: string;
  resource: keyof Resources | null;
}

export type GameEvent = ProductionEvent | RobberEvent;

export interface GameState {
  board: BoardState;
  players: Record<string, Player>;
  setupPhase: SetupPhaseState;
  setupOrder: string[];
  lastRoll: [number, number];
  boardStats: BoardStats;
  rollStatus: RollStatus;
  robberLocation: string; // Hex ID
  playersToDiscard: string[]; // List of player IDs who need to discard
  notification: GameEvent | null;
}

/** Framework-neutral lifecycle state exposed to Catan logic and views. */
export interface GameContext {
  currentPlayer: string;
  turn: number;
  phase?: GamePhase;
  stagesByPlayer?: Partial<Record<string, GameStage>>;
  numPlayers: number;
  gameover?: { winner?: string; draw?: boolean } | null;
}

export interface GameEvents {
  endTurn: () => void;
  setActivePlayers: (stages: Partial<Record<string, GameStage>>) => void;
}

export interface GameRandom {
  Die: (sides: number) => number;
  Shuffle: <T>(values: T[]) => T[];
}

export interface MoveContext {
  G: GameState;
  ctx: GameContext;
  events: GameEvents;
  random: GameRandom;
  silent?: boolean;
}

export type MoveHandler<Args extends unknown[] = []> =
  (context: MoveContext, ...args: Args) => void | GameState | 'INVALID_MOVE';

// Map of Move Names to their Argument Tuples
export interface MoveArguments {
  buildRoad: [string];
  buildSettlement: [string];
  buildCity: [string];
  tradeBank: [];
  rollDice: [];
  resolveRoll: [];
  endTurn: [];
  placeSettlement: [string];
  placeRoad: [string];
  regenerateBoard: [];
  dismissRobber: [string, string?]; // hexID, victimID (optional)
  buyDevCard: []; // Included for forward compatibility/BotCoach references
}

// Strict Discriminated Union for Bot Moves
export type BotMove = {
  [K in keyof MoveArguments]: {
    move: K;
    args: MoveArguments[K];
  }
}[keyof MoveArguments];

// Strict Discriminated Union for Redux-style payloads
export type MakeMovePayload = {
  [K in keyof MoveArguments]: {
    type: K;
    args: MoveArguments[K];
    playerID: string;
    credentials?: string;
  }
}[keyof MoveArguments];

export interface MakeMoveAction {
  type: 'MAKE_MOVE';
  payload: MakeMovePayload;
}

// Union type to handle both formats
export type GameAction = BotMove | MakeMoveAction;

// Strict Client Moves Interface
export type ValidMoveNames = Exclude<keyof MoveArguments, 'buyDevCard'>;

export type ClientMoves = {
  [K in ValidMoveNames]: (...args: MoveArguments[K]) => void;
};

export type GameCommands = ClientMoves;

/** Runtime-independent input consumed by the application screen. */
export interface GameViewProps {
  G: GameState;
  ctx: GameContext;
  moves: GameCommands;
  playerID: string | null;
}
