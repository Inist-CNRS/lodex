import { render } from '../test-utils';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CatalogModel } from '@lodex/common';
import { SiteRecap, type SiteRecapChoices } from './SiteRecap';

const models: CatalogModel[] = [
    { id: 'a', url: 'http://a.tar', loader: 'la', importTypes: ['url'] },
];
const choices: SiteRecapChoices = {
    modelId: 'a',
    dataSummary: 'data.csv',
    siteName: 'My site',
    theme: 'Nougat',
    autoPublish: true,
};

describe('SiteRecap', () => {
    it('should list the choices', () => {
        render(<SiteRecap choices={choices} models={models} />);
        expect(screen.getByText('mc_a_name')).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_import_mode+{"smart_count":1}'),
        ).toBeInTheDocument();
        expect(screen.getByText('data.csv')).toBeInTheDocument();
        expect(screen.getByText('My site')).toBeInTheDocument();
        expect(screen.getByText('Nougat')).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_recap_publication_auto'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_generation_time'),
        ).toBeInTheDocument();
    });

    it('should no longer warn about the generation time once the site is generated', () => {
        render(<SiteRecap choices={choices} models={models} isGenerated />);
        expect(
            screen.queryByText('site_wizard_generation_time'),
        ).not.toBeInTheDocument();
    });

    it('should give the whole value on hover', () => {
        render(<SiteRecap choices={choices} models={models} />);
        expect(screen.getByText('data.csv')).toHaveAttribute(
            'title',
            'data.csv',
        );
    });

    it('should display a dash for an empty site name and the review publication', () => {
        render(
            <SiteRecap
                choices={{ ...choices, siteName: '', autoPublish: false }}
                models={models}
            />,
        );
        expect(screen.getByText('—')).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_recap_publication_review'),
        ).toBeInTheDocument();
    });

    it('should not display any edit link without onEdit', () => {
        render(<SiteRecap choices={choices} models={models} />);
        expect(
            screen.queryByRole('button', { name: 'site_wizard_edit' }),
        ).not.toBeInTheDocument();
    });

    it('should call onEdit with the step, except for the publication', async () => {
        const onEdit = jest.fn();
        render(<SiteRecap choices={choices} models={models} onEdit={onEdit} />);
        const links = screen.getAllByRole('button', {
            name: 'site_wizard_edit',
        });
        expect(links).toHaveLength(4);
        for (const link of links) {
            await userEvent.click(link);
        }
        expect(onEdit.mock.calls.map(([step]) => step)).toEqual([
            'model',
            'data',
            'personalization',
            'personalization',
        ]);
    });

    it('should not show the AI search when it is not offered', () => {
        render(<SiteRecap choices={choices} models={models} />);
        expect(
            screen.queryByText('site_recap_ai_search'),
        ).not.toBeInTheDocument();
    });

    it.each([
        [true, 'yes'],
        [false, 'no'],
    ])(
        'should show whether the AI search is added (%s), with a link to its step',
        async (aiSearch, value) => {
            const onEdit = jest.fn();
            render(
                <SiteRecap
                    choices={{ ...choices, aiSearch }}
                    models={models}
                    onEdit={onEdit}
                />,
            );
            const row = screen.getByText('site_recap_ai_search').parentElement!;
            expect(within(row).getByText(value)).toBeInTheDocument();
            await userEvent.click(
                within(row).getByRole('button', { name: 'site_wizard_edit' }),
            );
            expect(onEdit).toHaveBeenCalledWith('aiSearch');
        },
    );
});
