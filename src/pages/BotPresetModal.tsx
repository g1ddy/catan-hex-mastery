import type { RefObject } from 'react';
import {
    BOT_PRESETS,
    BOT_PRESET_LIST,
    type BotPresetId,
} from '../bots/botCycle';
import { ModalDialog } from '../features/shared/components/ModalDialog';

interface BotPresetModalProps {
    dialogRef: RefObject<HTMLDialogElement>;
    selectedPreset: BotPresetId;
    onSelectPreset: (preset: BotPresetId) => void;
}

export function BotPresetModal({
    dialogRef,
    selectedPreset,
    onSelectPreset,
}: BotPresetModalProps) {
    // eslint-disable-next-line security/detect-object-injection
    const activePreset = BOT_PRESETS[selectedPreset];
    const rosterSummary = activePreset.pool.map((entry) => entry.name).join(' · ');

    return (
        <ModalDialog
            dialogRef={dialogRef}
            id="bot-preset-dialog"
            title="Bot Pool Preset"
            description="Opponents are drawn randomly from the active pool at match start."
            closeLabel="Close bot pool preset dialog"
            footer={
                <button
                    type="submit"
                    value="done"
                    className="min-h-[44px] rounded-lg border border-teal-400/40 bg-gradient-to-b from-teal-500 to-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:brightness-110 active:translate-y-0 motion-reduce:transition-none btn-focus-ring"
                >
                    Done
                </button>
            }
        >
            <fieldset className="m-0 border-0 p-0">
                <legend className="sr-only">Choose a bot pool preset</legend>

                <div className="flex flex-col gap-2.5">
                    {BOT_PRESET_LIST.map((preset) => {
                        const inputId = `bot-preset-${preset.id}`;
                        const descId = `bot-preset-desc-${preset.id}`;
                        const isSelected = selectedPreset === preset.id;

                        return (
                            <label
                                key={preset.id}
                                htmlFor={inputId}
                                data-selected={isSelected ? 'true' : 'false'}
                                className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition duration-150 motion-reduce:transition-none has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-400 ${
                                    isSelected
                                        ? 'border-teal-400/80 bg-teal-950/60 shadow-[inset_0_1px_0_rgba(94,234,212,0.16)]'
                                        : 'border-slate-700/80 bg-slate-800/75 hover:-translate-y-px hover:border-slate-500 hover:bg-slate-800 motion-reduce:hover:translate-y-0'
                                }`}
                            >
                                <input
                                    id={inputId}
                                    type="radio"
                                    name="bot-preset"
                                    value={preset.id}
                                    checked={isSelected}
                                    onChange={() => onSelectPreset(preset.id)}
                                    aria-describedby={descId}
                                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-teal-500"
                                />
                                <span className="flex min-w-0 flex-1 flex-col gap-1">
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="text-[0.95rem] font-bold text-slate-50">
                                            {preset.label}
                                        </span>
                                        <span className="whitespace-nowrap text-xs font-semibold text-amber-400">
                                            {preset.pool.length} bots
                                        </span>
                                    </span>
                                    <span id={descId} className="text-xs leading-relaxed text-slate-300">
                                        {preset.description}
                                    </span>
                                </span>
                            </label>
                        );
                    })}
                </div>
            </fieldset>

            <div
                className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300"
                aria-live="polite"
            >
                <span className="font-semibold text-slate-400">Active pool:</span>
                <span className="text-slate-100">{rosterSummary}</span>
            </div>
        </ModalDialog>
    );
}
