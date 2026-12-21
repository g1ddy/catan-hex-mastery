import { useEffect, useId, type ReactNode, type RefObject } from 'react';
import { X } from 'lucide-react';

export interface ModalDialogProps {
    dialogRef: RefObject<HTMLDialogElement>;
    id?: string;
    title: string;
    description?: string;
    closeLabel?: string;
    closedBy?: 'any' | 'closerequest' | 'none';
    onClose?: (returnValue: string) => void;
    footer?: ReactNode;
    children: ReactNode;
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

const attachLightDismissFallback = (dialog: HTMLDialogElement): (() => void) => {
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
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
    };
};

export function ModalDialog({
    dialogRef,
    id,
    title,
    description,
    closeLabel,
    closedBy = 'any',
    onClose,
    footer,
    children,
}: ModalDialogProps) {
    const titleId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        dialog.setAttribute('closedby', closedBy);

        const handleClose = () => {
            const result = dialog.returnValue;
            dialog.returnValue = '';
            onClose?.(result);
        };
        dialog.addEventListener('close', handleClose);

        const needsFallback = closedBy === 'any' && !('closedBy' in HTMLDialogElement.prototype);
        const detachFallback = needsFallback ? attachLightDismissFallback(dialog) : undefined;

        return () => {
            dialog.removeEventListener('close', handleClose);
            detachFallback?.();
        };
    }, [dialogRef, closedBy, onClose]);

    return (
        <dialog
            ref={dialogRef}
            id={id}
            aria-labelledby={titleId}
            className="modal-dialog m-auto w-[min(34rem,calc(100vw-2rem))] max-h-[min(86dvh,42rem)] rounded-2xl border border-slate-700 border-t-slate-500/40 bg-slate-900 p-0 text-slate-100 shadow-2xl [color-scheme:dark]"
        >
            <form method="dialog" className="flex flex-col gap-4 p-5 sm:p-6">
                <header className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <h1 id={titleId} className="m-0 text-xl font-bold tracking-tight text-slate-50">
                            {title}
                        </h1>
                        {description && (
                            <p className="mt-1 text-sm leading-relaxed text-slate-300">
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="submit"
                        value="close"
                        aria-label={closeLabel ?? `Close ${title} dialog`}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-700 hover:text-white motion-reduce:transition-none btn-focus-ring"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>

                {children}

                {footer && (
                    <footer className="flex items-center justify-end gap-2">
                        {footer}
                    </footer>
                )}
            </form>
        </dialog>
    );
}
