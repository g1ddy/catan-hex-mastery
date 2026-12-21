import { useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { Tooltip } from 'react-tooltip';
import { GAME_CONFIG } from '../game/core/config';
import {
    BOT_PRESETS,
    DEFAULT_BOT_PRESET,
    isBotPresetId,
    type BotPresetId,
} from '../bots/botCycle';
import { BotPresetModal } from './BotPresetModal';
import 'react-tooltip/dist/react-tooltip.css';
import '../styles/setup-page.css';

const LOCAL_MODE_WARNING = '3-4 Player modes are unavailable in Local Pass-and-Play.';
const SUPPORTED_PLAYER_COUNTS = [2, 3, 4];
const DEBUG_PLAYER_COUNT = 2;
const APP_VERSION_FALLBACK = 'DEV-LOCAL';
const BOT_SCENARIO_PLAYER_COUNT = 3;

const pluralize = (count: number, noun: string) => `${count} ${noun}${count !== 1 ? 's' : ''}`;

const generateLabel = (humans: number, bots: number) => {
    if (humans === 0) return '0 Players (Auto Play)';
    if (bots === 0) return `${pluralize(humans, 'Player')} (No Bots)`;
    return `${pluralize(humans, 'Player')} vs ${pluralize(bots, 'Bot')}`;
};

const getInitialPreset = (search: string): BotPresetId => {
    const param = new URLSearchParams(search).get('bot_preset');
    return isBotPresetId(param) ? param : DEFAULT_BOT_PRESET;
};

function HexClusterMark() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 40 40"
            fill="none"
            className="setup-hex-mark"
        >
            <polygon
                points="20,3 28.5,8 28.5,18 20,23 11.5,18 11.5,8"
                stroke="currentColor"
                strokeWidth="2"
                fill="currentColor"
                fillOpacity="0.16"
            />
            <polygon
                points="11.5,18 20,23 20,33 11.5,38 3,33 3,23"
                stroke="currentColor"
                strokeWidth="1.75"
                fill="currentColor"
                fillOpacity="0.08"
            />
            <polygon
                points="28.5,18 37,23 37,33 28.5,38 20,33 20,23"
                stroke="currentColor"
                strokeWidth="1.75"
                fill="currentColor"
                fillOpacity="0.08"
            />
        </svg>
    );
}

function SeatCompositionDots({ humans, bots }: { humans: number; bots: number }) {
    return (
        <span className="seat-dots" aria-hidden="true">
            {Array.from({ length: humans }, (_, idx) => (
                <span key={`h-${idx}`} className="seat-dot seat-dot--human" />
            ))}
            {Array.from({ length: bots }, (_, idx) => (
                <span key={`b-${idx}`} className="seat-dot seat-dot--bot" />
            ))}
        </span>
    );
}

export function SetupPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const presetDialogRef = useRef<HTMLDialogElement>(null);
    const initialSearch = location.search || window.location.search;
    const [selectedPreset, setSelectedPreset] = useState<BotPresetId>(() => getInitialPreset(initialSearch));

    const openPresetModal = () => {
        const dialog = presetDialogRef.current;
        if (!dialog || dialog.open) return;
        dialog.showModal();
        dialog.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.focus();
    };

    const startGame = (numPlayers: number, mode: string, numBots: number = 0) => {
        const params = new URLSearchParams(location.search || window.location.search);
        if (!params.has('bot_scenario') && numBots > 0) {
            params.set('bot_preset', selectedPreset);
        }
        const serialized = params.toString();
        const search = serialized ? `?${serialized}` : '';

        navigate(
            { pathname: '/game', search },
            {
                state: {
                    numPlayers,
                    mode,
                    numBots,
                    botPreset: selectedPreset,
                    matchID: `${mode}-${Date.now()}`,
                },
            }
        );
    };

    const isLocalMode = GAME_CONFIG.mode === 'local';
    // eslint-disable-next-line security/detect-object-injection
    const activePreset = BOT_PRESETS[selectedPreset];

    return (
        <div className="setup-shell">
            <Tooltip id="setup-tooltip" />

            <main className="setup-main">
                <header className="setup-header">
                    <div className="setup-brand">
                        <HexClusterMark />
                        <h1 className="setup-title">Hex Mastery</h1>
                    </div>
                    <p className="setup-subtitle">
                        Train opening settlement placement and mid-game Catan strategy with real-time
                        board analytics, Coach Mode heatmaps, and configurable Fast or Deep MCTS opponents.
                    </p>
                </header>

                <div className="setup-workbench">
                    <section className="preset-summary-bar" aria-labelledby="bot-preset-heading">
                        <div className="preset-summary-copy">
                            <div className="preset-summary-meta">
                                <h2 id="bot-preset-heading" className="setup-section-title">
                                    Bot Pool Preset
                                </h2>
                                <span className="preset-count">{activePreset.pool.length} bots</span>
                            </div>
                            <p className="preset-summary-active">
                                <strong className="preset-summary-name">{activePreset.label}</strong>
                                <span className="preset-summary-sep" aria-hidden="true">·</span>
                                <span className="preset-summary-desc">{activePreset.description}</span>
                            </p>
                        </div>

                        <button
                            id="open-bot-preset-modal"
                            type="button"
                            onClick={openPresetModal}
                            aria-haspopup="dialog"
                            aria-controls="bot-preset-dialog"
                            className="preset-trigger-btn"
                        >
                            <SlidersHorizontal size={16} aria-hidden="true" />
                            <span>Change Preset</span>
                        </button>
                    </section>

                    <section className="setup-section" aria-labelledby="bot-scenarios-heading">
                        <div className="setup-section-head">
                            <h2 id="bot-scenarios-heading" className="setup-section-title">
                                Bot Scenarios
                            </h2>
                            <span className="setup-section-hint">3-seat Catan training table</span>
                        </div>

                        <div className="scenario-grid">
                            {Array.from({ length: BOT_SCENARIO_PLAYER_COUNT + 1 }, (_, i) => {
                                const humans = i;
                                const bots = BOT_SCENARIO_PLAYER_COUNT - i;
                                const scenarioId = `scenario-${humans}h-${bots}b`;

                                return (
                                    <button
                                        key={scenarioId}
                                        id={scenarioId}
                                        type="button"
                                        onClick={() => startGame(BOT_SCENARIO_PLAYER_COUNT, 'local', bots)}
                                        className="scenario-btn"
                                    >
                                        <SeatCompositionDots humans={humans} bots={bots} />
                                        <span>{generateLabel(humans, bots)}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="seat-legend" aria-hidden="true">
                            <span className="seat-legend-item">
                                <span className="seat-dot seat-dot--human" /> Human seat
                            </span>
                            <span className="seat-legend-item">
                                <span className="seat-dot seat-dot--bot" /> Bot seat ({activePreset.label})
                            </span>
                        </div>
                    </section>

                    {import.meta.env.DEV && (
                        <>
                            <hr className="dev-divider" />
                            <section className="dev-section" aria-labelledby="dev-tools-heading">
                                <div className="dev-row">
                                    <div>
                                        <h2 id="dev-tools-heading" className="setup-section-title">
                                            Developer Modes
                                        </h2>
                                        <span className="setup-section-hint">
                                            Dev-only debug panel and legacy pass-and-play launchers
                                        </span>
                                    </div>
                                    <button
                                        id="dev-singleplayer-debug"
                                        type="button"
                                        onClick={() => startGame(DEBUG_PLAYER_COUNT, 'singleplayer')}
                                        data-tooltip-id="setup-tooltip"
                                        data-tooltip-content="Single Player Debug Mode: Enables advanced AI controls and boardgame.io Debug Panel"
                                        className="dev-btn"
                                    >
                                        1 Player (Debug)
                                    </button>
                                </div>

                                <div className="legacy-grid">
                                    {SUPPORTED_PLAYER_COUNTS.map((num) => {
                                        const isDisabled = isLocalMode && num > 2;
                                        return (
                                            <div
                                                key={num}
                                                data-tooltip-id={isDisabled ? 'setup-tooltip' : undefined}
                                                data-tooltip-content={isDisabled ? LOCAL_MODE_WARNING : undefined}
                                            >
                                                <button
                                                    id={`legacy-players-${num}`}
                                                    type="button"
                                                    onClick={() => !isDisabled && startGame(num, 'local')}
                                                    aria-label={`Start game with ${num} players`}
                                                    aria-disabled={isDisabled}
                                                    className="dev-btn"
                                                >
                                                    {num} Players
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>

                                {isLocalMode && (
                                    <p className="setup-warning">* {LOCAL_MODE_WARNING}</p>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </main>

            <footer className="setup-footer">
                v{import.meta.env.VITE_APP_VERSION || APP_VERSION_FALLBACK}
            </footer>

            <BotPresetModal
                dialogRef={presetDialogRef}
                selectedPreset={selectedPreset}
                onSelectPreset={setSelectedPreset}
            />
        </div>
    );
}
