import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SidePanel, type SidePanelProps } from './SidePanel';

const renderPanel = (props: Partial<SidePanelProps> = {}) =>
    render(
        <SidePanel
            open
            onClose={jest.fn()}
            title="Sources"
            count="3 results"
            width={480}
            variant="modal"
            closeLabel="close"
            {...props}
        >
            <p>content</p>
        </SidePanel>,
    );

describe('<SidePanel />', () => {
    it('shows the title, the count and closes', async () => {
        const onClose = jest.fn();
        renderPanel({ onClose });

        expect(
            screen.getByRole('heading', { name: 'Sources' }),
        ).toBeInTheDocument();
        expect(screen.getByText('3 results')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'close' }));
        expect(onClose).toHaveBeenCalled();
    });

    it('is a modal dialog named after its title', () => {
        renderPanel();

        expect(screen.getByRole('dialog', { name: 'Sources' })).toHaveAttribute(
            'aria-modal',
            'true',
        );
    });

    it('is a region named after its title when persistent', () => {
        renderPanel({ variant: 'persistent' });

        expect(
            screen.getByRole('region', { name: 'Sources' }),
        ).toBeInTheDocument();
    });

    it('keeps only divs directly in the panel', () => {
        renderPanel();

        const dialog = screen.getByRole('dialog', { name: 'Sources' });
        expect(dialog.children.length).toBeGreaterThan(0);
        expect(
            Array.from(dialog.children).every(
                (child) => child.tagName === 'DIV',
            ),
        ).toBe(true);
    });

    it('keeps the dialog role off the drawer paper', () => {
        renderPanel();

        const dialog = screen.getByRole('dialog', { name: 'Sources' });
        expect(dialog).not.toHaveClass('MuiPaper-root');
        expect(dialog.parentElement).toHaveClass('MuiPaper-root');
        expect(
            Array.from(dialog.parentElement!.children).every(
                (child) => child.tagName === 'DIV',
            ),
        ).toBe(true);
    });

    it('renders no count line for an empty count', () => {
        renderPanel({ count: '' });

        expect(screen.queryByText('0')).not.toBeInTheDocument();
        expect(
            screen.getByRole('heading', { name: 'Sources' }).nextSibling,
        ).toBeNull();
    });

    it('renders a count of 0', () => {
        renderPanel({ count: 0 });

        expect(screen.getByText('0')).toBeInTheDocument();
    });

    it('renders no heading and no label without a title', () => {
        renderPanel({ title: undefined });

        expect(screen.queryByRole('heading')).not.toBeInTheDocument();
        expect(screen.getByRole('dialog')).not.toHaveAttribute(
            'aria-labelledby',
        );
    });

    it('is as wide as asked', () => {
        renderPanel({ variant: 'persistent', width: 384 });

        expect(screen.getByRole('region', { name: 'Sources' })).toHaveStyle({
            width: '384px',
        });
    });

    it('hides its content when a persistent panel is closed', () => {
        renderPanel({ variant: 'persistent', open: false });

        // hidden, the title no longer names the region: query it without a name
        expect(screen.getByRole('region', { hidden: true })).not.toBeVisible();
        expect(screen.queryByText('content')).not.toBeVisible();
    });
});
