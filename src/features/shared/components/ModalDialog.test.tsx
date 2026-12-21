/**
 * @jest-environment jsdom
 */
import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ModalDialog } from './ModalDialog';

jest.mock('lucide-react', () => ({
    X: (props: Record<string, unknown>) => <svg data-testid="icon-x" {...props} />,
}));

describe('ModalDialog', () => {
    it('renders a native dialog labeled by its heading without redundant ARIA attributes', () => {
        const dialogRef = createRef<HTMLDialogElement>();
        render(
            <ModalDialog
                dialogRef={dialogRef}
                id="test-modal"
                title="Settings"
                description="Adjust game options."
                footer={<button type="submit" value="save">Save</button>}
            >
                <p>Modal content</p>
            </ModalDialog>
        );

        const dialog = dialogRef.current;
        expect(dialog).not.toBeNull();
        expect(dialog?.tagName).toBe('DIALOG');
        expect(dialog).toHaveAttribute('id', 'test-modal');
        expect(dialog).toHaveAttribute('closedby', 'any');
        expect(dialog).not.toHaveAttribute('role');
        expect(dialog).not.toHaveAttribute('aria-modal');

        const heading = screen.getByRole('heading', { level: 1, name: 'Settings', hidden: true });
        expect(dialog).toHaveAttribute('aria-labelledby', heading.id);
        expect(screen.getByText('Adjust game options.')).toBeInTheDocument();
        expect(screen.getByText('Modal content')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Close Settings dialog', hidden: true })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save', hidden: true })).toBeInTheDocument();
    });

    it('reports and resets returnValue when closed', () => {
        const dialogRef = createRef<HTMLDialogElement>();
        const onClose = jest.fn();

        render(
            <ModalDialog dialogRef={dialogRef} title="Confirm" onClose={onClose}>
                <p>Body</p>
            </ModalDialog>
        );

        const dialog = dialogRef.current!;
        dialog.returnValue = 'done';
        fireEvent(dialog, new Event('close'));

        expect(onClose).toHaveBeenCalledWith('done');
        expect(dialog.returnValue).toBe('');
    });

    it('falls back to pointer-boundary light dismiss when native closedBy is unavailable', () => {
        const dialogRef = createRef<HTMLDialogElement>();
        render(
            <ModalDialog dialogRef={dialogRef} title="Light Dismiss">
                <p>Body</p>
            </ModalDialog>
        );

        const dialog = dialogRef.current!;
        const closeMock = jest.fn();
        dialog.close = closeMock;
        dialog.getBoundingClientRect = () =>
            ({ left: 100, right: 300, top: 100, bottom: 300, width: 200, height: 200 } as DOMRect);

        const dispatchPointer = (type: 'pointerdown' | 'pointerup', clientX: number, clientY: number) => {
            fireEvent(dialog, new MouseEvent(type, { bubbles: true, clientX, clientY }));
        };

        // Click inside dialog bounds should not dismiss
        dispatchPointer('pointerdown', 150, 150);
        dispatchPointer('pointerup', 150, 150);
        expect(closeMock).not.toHaveBeenCalled();

        // Drag starting inside and releasing outside should not dismiss
        dispatchPointer('pointerdown', 150, 150);
        dispatchPointer('pointerup', 20, 20);
        expect(closeMock).not.toHaveBeenCalled();

        // Press and release outside dialog bounds dismisses
        dispatchPointer('pointerdown', 20, 20);
        dispatchPointer('pointerup', 20, 20);
        expect(closeMock).toHaveBeenCalledTimes(1);
    });
});
