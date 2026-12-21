import { useEffect, type RefObject } from 'react';
import { X } from 'lucide-react';
import {
    BOT_PRESETS,
    BOT_PRESET_LIST,
    type BotPresetId,
} from '../bots/botCycle';

interface BotPresetModalProps {
    dialogRef: RefObject<HTMLDialogElement>;
    selectedPreset: BotPresetId;
    onSelectPreset: (preset: BotPresetId) => void;
}

const isPointerOutsideDialog = (event: PointerEvent, dialog: HTMLDialogElement): boolean => {
    const rect = dialog.getBoundingClientRect();
    return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
    );
};

export function BotPresetModal({
    dialogRef,
    selectedPreset,
    onSelectPreset,
}: BotPresetModalProps) {
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        dialog.setAttribute('closedby', 'any');

        const handleClose = () => {
            dialog.returnValue = '';
        };
        dialog.addEventListener('close', handleClose);

        if ('closedBy' in HTMLDialogElement.prototype) {
            return () => {
                dialog.removeEventListener('close', handleClose);
            };
        }

        let pressedOutside = false;
        const handlePointerDown = (event: PointerEvent) => {
            pressedOutside = isPointerOutsideDialog(event, dialog);
        };
        const handlePointerUp = (event: PointerEvent) => {
            if (pressedOutside && isPointerOutsideDialog(event, dialog)) {
                dialog.close();
            }
            pressedOutside = false;
        };

        dialog.addEventListener('pointerdown', handlePointerDown);
        dialog.addEventListener('pointerup', handlePointerUp);

        return () => {
            dialog.removeEventListener('close', handleClose);
            dialog.removeEventListener('pointerdown', handlePointerDown);
            dialog.removeEventListener('pointerup', handlePointerUp);
        };
    }, [dialogRef]);

    // eslint-disable-next-line security/detect-object-injection
    const activePreset = BOT_PRESETS[selectedPreset];
    const rosterSummary = activePreset.pool.map((entry) => entry.name).join(' · ');

    return (
        <dialog
            ref={dialogRef}
            id="bot-preset-dialog"
            className="preset-dialog"
            aria-labelledby="bot-preset-dialog-title"
        >
            <form method="dialog" className="preset-dialog-form">
                <header className="preset-dialog-header">
                    <div>
                        <h1 id="bot-preset-dialog-title" className="preset-dialog-title">
                            Bot Pool Preset
                        </h1>
                        <p className="preset-dialog-subtitle">
                            Opponents are drawn randomly from the active pool at match start.
                        </p>
                    </div>
                    <button
                        type="submit"
                        value="close"
                        className="preset-dialog-close"
                        aria-label="Close bot pool preset dialog"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>

                <fieldset className="preset-dialog-fieldset">
                    <legend className="setup-sr-only">Choose a bot pool preset</legend>

                    <div className="preset-list">
                        {BOT_PRESET_LIST.map((preset) => {
                            const inputId = `bot-preset-${preset.id}`;
                            const descId = `bot-preset-desc-${preset.id}`;
                            const isSelected = selectedPreset === preset.id;

                            return (
                                <label
                                    key={preset.id}
                                    htmlFor={inputId}
                                    className="preset-option"
                                    data-selected={isSelected ? 'true' : 'false'}
                                >
                                    <input
                                        id={inputId}
                                        type="radio"
                                        name="bot-preset"
                                        value={preset.id}
                                        checked={isSelected}
                                        onChange={() => onSelectPreset(preset.id)}
                                        aria-describedby={descId}
                                        className="preset-radio"
                                    />
                                    <span className="preset-body">
                                        <span className="preset-label-row">
                                            <span className="preset-label">{preset.label}</span>
                                            <span className="preset-count">{preset.pool.length} bots</span>
                                        </span>
                                        <span id={descId} className="preset-desc">
                                            {preset.description}
                                        </span>
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                </fieldset>

                <div className="roster-strip" aria-live="polite">
                    <span className="roster-strip-label">Active pool:</span>
                    <span className="roster-names">{rosterSummary}</span>
                </div>

                <footer className="preset-dialog-footer">
                    <button type="submit" value="done" className="preset-dialog-done">
                        Done
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
