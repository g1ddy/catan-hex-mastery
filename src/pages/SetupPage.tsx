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
            className="h-9 w-9 shrink-0 text-amber-400"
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
        <span className="inline-flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: humans }, (_, idx) => (
                <span key={`h-${idx}`} className="h-2 w-2 rounded-full bg-amber-400" />
            ))}
            {Array.from({ length: bots }, (_, idx) => (
                <span
                    key={`b-${idx}`}
                    className="h-2 w-2 rounded-full border border-teal-900/50 bg-teal-100/90"
                />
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
        <div className="setup-shell relative flex h-full w-full flex-col items-center justify-between overflow-y-auto bg-slate-950 bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,rgba(217,119,6,0.14),transparent_70%),radial-gradient(ellipse_60%_45%_at_88%_95%,rgba(20,184,166,0.12),transparent_70%)] px-4 py-6 text-slate-100 sm:px-8 sm:py-10 [color-scheme:dark]">
            <Tooltip id="setup-tooltip" />

            <main className="my-auto flex w-full max-w-4xl shrink-0 flex-col gap-7">
                <header className="flex flex-col items-center gap-3 text-center">
                    <div className="inline-flex items-center gap-3">
                        <HexClusterMark />
                        <h1 className="m-0 text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
                            Hex Mastery
                        </h1>
                    </div>
                    <p className="m-0 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                        Train opening settlement placement and mid-game Catan strategy with real-time
                        board analytics, Coach Mode heatmaps, and configurable Fast or Deep MCTS opponents.
                    </p>
                </header>

                <div className="flex flex-col gap-6 rounded-2xl border border-slate-800 border-t-slate-600/40 bg-slate-900/90 p-5 shadow-2xl sm:p-8">
                    <section
                        className="preset-summary-bar flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-xl border border-slate-700/80 bg-slate-800/75 px-4 py-3.5"
                        aria-labelledby="bot-preset-heading"
                    >
                        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
                            <div className="flex items-center gap-2.5">
                                <h2
                                    id="bot-preset-heading"
                                    className="m-0 text-xs font-bold uppercase tracking-wider text-slate-300"
                                >
                                    Bot Pool Preset
                                </h2>
                                <span className="whitespace-nowrap text-xs font-semibold text-amber-400">
                                    {activePreset.pool.length} bots
                                </span>
                            </div>
                            <p className="m-0 text-sm leading-snug text-slate-300">
                                <strong className="font-bold text-slate-50">{activePreset.label}</strong>
                                <span className="mx-1.5 text-slate-500" aria-hidden="true">·</span>
                                <span>{activePreset.description}</span>
                            </p>
                        </div>

                        <button
                            id="open-bot-preset-modal"
                            type="button"
                            onClick={openPresetModal}
                            aria-haspopup="dialog"
                            aria-controls="bot-preset-dialog"
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-600 bg-slate-700/80 px-4 py-2.5 text-sm font-semibold text-slate-50 transition hover:-translate-y-px hover:border-amber-400 hover:bg-slate-700 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto btn-focus-ring"
                        >
                            <SlidersHorizontal size={16} aria-hidden="true" />
                            <span>Change Preset</span>
                        </button>
                    </section>

                    <section className="flex flex-col gap-3.5" aria-labelledby="bot-scenarios-heading">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h2
                                id="bot-scenarios-heading"
                                className="m-0 text-xs font-bold uppercase tracking-wider text-slate-300"
                            >
                                Bot Scenarios
                            </h2>
                            <span className="text-xs text-slate-400">3-seat Catan training table</span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 min-[341px]:grid-cols-2 md:grid-cols-4">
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
                                        className="flex min-h-[4.5rem] w-full flex-col items-center justify-center gap-2 rounded-xl border border-teal-400/45 border-t-teal-300/50 bg-gradient-to-b from-teal-500 to-teal-700 px-2.5 py-3 text-center text-sm font-bold leading-snug text-white shadow-lg shadow-teal-950/50 transition duration-150 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 active:scale-[0.985] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 btn-focus-ring"
                                    >
                                        <SeatCompositionDots humans={humans} bots={bots} />
                                        <span>{generateLabel(humans, bots)}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div
                            className="flex flex-wrap justify-center gap-4 text-xs text-slate-400"
                            aria-hidden="true"
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-amber-400" /> Human seat
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full border border-teal-900/50 bg-teal-100/90" />{' '}
                                Bot seat ({activePreset.label})
                            </span>
                        </div>
                    </section>

                    {import.meta.env.DEV && (
                        <>
                            <hr className="m-0 border-0 border-t border-slate-800" />
                            <section className="flex flex-col gap-4" aria-labelledby="dev-tools-heading">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2
                                            id="dev-tools-heading"
                                            className="m-0 text-xs font-bold uppercase tracking-wider text-slate-300"
                                        >
                                            Developer Modes
                                        </h2>
                                        <span className="text-xs text-slate-400">
                                            Dev-only debug panel and legacy pass-and-play launchers
                                        </span>
                                    </div>
                                    <button
                                        id="dev-singleplayer-debug"
                                        type="button"
                                        onClick={() => startGame(DEBUG_PLAYER_COUNT, 'singleplayer')}
                                        data-tooltip-id="setup-tooltip"
                                        data-tooltip-content="Single Player Debug Mode: Enables advanced AI controls and boardgame.io Debug Panel"
                                        className="min-h-[44px] rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 transition-colors hover:border-amber-400 hover:bg-slate-700 motion-reduce:transition-none btn-focus-ring"
                                    >
                                        1 Player (Debug)
                                    </button>
                                </div>

                                <div className="grid grid-cols-3 gap-2.5">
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
                                                    className={`min-h-[44px] w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 transition-colors motion-reduce:transition-none btn-focus-ring ${
                                                        isDisabled
                                                            ? 'cursor-not-allowed opacity-45'
                                                            : 'hover:border-amber-400 hover:bg-slate-700'
                                                    }`}
                                                >
                                                    {num} Players
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>

                                {isLocalMode && (
                                    <p className="m-0 text-xs italic text-slate-400">* {LOCAL_MODE_WARNING}</p>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </main>

            <footer className="mt-6 shrink-0 text-center font-mono text-xs text-slate-500">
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
