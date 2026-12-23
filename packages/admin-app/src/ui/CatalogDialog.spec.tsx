import { fireEvent, screen, within } from '@testing-library/react';
import { render } from '../test-utils';
import { CatalogDialog, type CatalogItem } from './CatalogDialog';

const ITEMS: CatalogItem[] = [
    {
        id: 'bars',
        title: 'Diagramme en barres',
        description: 'Barres horizontales ou verticales',
        category: 'chart',
        links: [{ href: 'https://doc', label: 'Documentation', icon: 'D' }],
    },
    { id: 'pie', title: 'Diagramme circulaire', category: 'chart' },
    { id: 'title', title: 'Titre', description: 'Un titre', category: 'text' },
];

const CATEGORIES = [
    { id: 'text', label: 'Texte' },
    { id: 'chart', label: 'Graphique' },
];

const renderCatalog = (props = {}) => {
    const onSelect = jest.fn();
    render(
        <CatalogDialog
            open
            onClose={jest.fn()}
            title="Choisir un format"
            items={ITEMS}
            categories={CATEGORIES}
            selectedId="pie"
            onSelect={onSelect}
            {...props}
        />,
    );
    return { onSelect };
};

const shownTitles = () =>
    screen
        .getAllByRole('listitem')
        // the title alone, without the category shown beside it
        .map(
            (item) =>
                item.querySelector('button span')?.firstChild?.textContent,
        );

describe('CatalogDialog', () => {
    it('lists every item, with a count per category', () => {
        renderCatalog();
        expect(shownTitles()).toEqual([
            'Diagramme en barres',
            'Diagramme circulaire',
            'Titre',
        ]);
        // the current item is marked, in the corner of its card
        expect(
            within(screen.getAllByRole('listitem')[1]).getByTitle(
                'catalog_current',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: /Graphique\s*2/ }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: /all\s*3/ }),
        ).toBeInTheDocument();
    });

    it('filters by category', () => {
        renderCatalog();
        fireEvent.click(screen.getByRole('button', { name: /Texte\s*1/ }));
        expect(shownTitles()).toEqual(['Titre']);
    });

    it('searches titles and descriptions in every category', () => {
        renderCatalog();
        fireEvent.click(screen.getByRole('button', { name: /Texte\s*1/ }));
        fireEvent.change(screen.getByLabelText('catalog_search'), {
            target: { value: 'verticales' },
        });
        expect(shownTitles()).toEqual(['Diagramme en barres']);
    });

    it('opens on the suggestions when there are some', () => {
        renderCatalog({ suggestedIds: ['title', 'bars'] });
        expect(shownTitles()).toEqual(['Titre', 'Diagramme en barres']);
    });

    it('marks the current item and selects an item on click', () => {
        const { onSelect } = renderCatalog();
        expect(
            screen.getByRole('button', { name: /Diagramme circulaire/ }),
        ).toHaveAttribute('aria-pressed', 'true');

        fireEvent.click(screen.getByRole('button', { name: /Titre/ }));
        expect(onSelect).toHaveBeenCalledWith('title');
    });

    it('shows the links of an item', () => {
        renderCatalog();
        expect(
            screen.getByRole('link', { name: 'Documentation' }),
        ).toHaveAttribute('href', 'https://doc');
    });
});
