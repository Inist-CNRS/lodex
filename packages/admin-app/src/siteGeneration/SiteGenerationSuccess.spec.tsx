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

    describe('AI search failure', () => {
        const failure = {
            precomputedName: 'Recherche IA',
            message: 'index failed',
        };

        it('warns that the site was generated without the AI search', async () => {
            render(
                <SiteGenerationSuccess
                    isPublished
                    kind="wizard"
                    aiSearchFailure={failure}
                    onClose={jest.fn()}
                />,
            );
            expect(screen.getByRole('alert')).toHaveTextContent(
                'site_generation_ai_search_failed',
            );
            expect(screen.queryByText('index failed')).not.toBeVisible();
            await userEvent.click(
                screen.getByRole('button', { name: 'error_detail' }),
            );
            expect(screen.getByText('index failed')).toBeVisible();
        });

        it('warns that the AI search was turned off for a data add', () => {
            render(
                <SiteGenerationSuccess
                    isPublished
                    kind="addData"
                    aiSearchFailure={{ precomputedName: 'Recherche IA' }}
                    onClose={jest.fn()}
                />,
            );
            expect(screen.getByRole('alert')).toHaveTextContent(
                'site_generation_ai_search_disabled',
            );
        });

        it('has no warning without failure', () => {
            render(<SiteGenerationSuccess isPublished onClose={jest.fn()} />);
            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        });
    });
});
