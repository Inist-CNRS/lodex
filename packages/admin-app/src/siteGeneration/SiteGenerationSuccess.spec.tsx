import { render } from '../test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteGenerationSuccess } from './SiteGenerationSuccess';

jest.mock('./Fireworks', () => ({ Fireworks: () => null }));

describe('SiteGenerationSuccess', () => {
    it('offers to view a published site, and tells how to go on', async () => {
        const onClose = jest.fn();
        render(<SiteGenerationSuccess isPublished onClose={onClose} />);
        expect(
            screen.getByRole('heading', { name: 'site_generation_done_title' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'site_generation_view_site' }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_success_view'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_success_display'),
        ).toBeInTheDocument();
        await userEvent.click(
            screen.getByRole('button', { name: 'site_wizard_success_admin' }),
        );
        expect(onClose).toHaveBeenCalled();
    });

    it('tells to publish a site not published yet', () => {
        render(
            <SiteGenerationSuccess isPublished={false} onClose={jest.fn()} />,
        );
        expect(
            screen.getByRole('heading', {
                name: 'site_generation_configured_title',
            }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_success_publish'),
        ).toBeInTheDocument();
    });
});
