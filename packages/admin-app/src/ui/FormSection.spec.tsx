import { fireEvent, screen } from '@testing-library/react';
import { render } from '../test-utils';
import { FormSection, FormSections } from './FormSection';
import { SideDrawer } from './SideDrawer';
import { StatusChip } from './StatusChip';

describe('FormSection', () => {
    it('is a named region with its content', () => {
        render(
            <FormSections>
                <FormSection title="Service web">
                    <input aria-label="URL" />
                </FormSection>
            </FormSections>,
        );
        const section = screen.getByRole('region', { name: 'Service web' });
        expect(section).toContainElement(screen.getByLabelText('URL'));
        expect(screen.queryByText('to_fill_in')).toBeNull();
    });

    it('flags a section with a required value still empty', () => {
        render(
            <FormSection title="Colonnes sources" incomplete>
                <span />
            </FormSection>,
        );
        expect(screen.getByText('to_fill_in')).toBeInTheDocument();
    });
});

describe('StatusChip', () => {
    it('shows the translated status, with an optional detail', () => {
        render(<StatusChip status="IN_PROGRESS" detail="2 min" />);
        expect(
            screen.getByText('enrichment_status_running (2 min)'),
        ).toBeInTheDocument();
    });

    it('treats a missing status as not started', () => {
        render(<StatusChip status={undefined} />);
        expect(
            screen.getByText('enrichment_status_not_started'),
        ).toBeInTheDocument();
    });
});

describe('SideDrawer', () => {
    it('is a dialog named by its title, closed with the close button', () => {
        const onClose = jest.fn();
        render(
            <SideDrawer
                open
                onClose={onClose}
                title="Colonne title"
                actions={<button>Sauvegarder</button>}
            >
                <textarea aria-label="Valeur" />
            </SideDrawer>,
        );
        expect(screen.getByLabelText('Valeur')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Sauvegarder' }),
        ).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'close' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
