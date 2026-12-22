import { render, screen, within } from '@testing-library/react';
import { createBrowserHistory } from 'history';
import { Router } from 'react-router-dom';
import type { AiSearchDocument } from '@lodex/common';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchCitationPanel } from './AiSearchCitationPanel';

const anchorInBody = () => {
    const anchor = document.createElement('span');
    document.body.appendChild(anchor);
    return anchor;
};

const renderPanel = (
    documents: AiSearchDocument[],
    anchor: HTMLElement | null = anchorInBody(),
) =>
    render(
        <Router history={createBrowserHistory({ basename: '/instance/t1' })}>
            <TestI18N>
                <AiSearchCitationPanel
                    anchor={anchor}
                    documents={documents}
                    onPointerEnter={jest.fn()}
                    onPointerLeave={jest.fn()}
                    onKeyDown={jest.fn()}
                    onBlur={jest.fn()}
                    panelRef={jest.fn()}
                />
            </TestI18N>
        </Router>,
    );

describe('AiSearchCitationPanel', () => {
    it('lists documents that carry a ref, as the routine returns them', () => {
        renderPanel([{ uri: 'uid:/aaa', title: 'Saturne', ref: 'uid:/aaa' }]);
        expect(screen.getByRole('link')).toHaveTextContent('Saturne');
    });

    it('lists each document with its title, uri and a link in a new tab', () => {
        renderPanel([
            { uri: 'uid:/aaa', title: 'Interruption volontaire de grossesse' },
            { uri: 'uid:/bbb', title: 'Les anneaux de Saturne' },
        ]);
        const dialog = screen.getByRole('dialog', {
            name: 'ai_search_cited_sources',
        });
        const links = within(dialog).getAllByRole('link');
        expect(links).toHaveLength(2);
        expect(links[0]).toHaveAttribute('href', '/instance/t1/uid:/aaa');
        expect(links[0]).toHaveAttribute('target', '_blank');
        expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');
        expect(links[0]).toHaveTextContent(
            'Interruption volontaire de grossesse',
        );
        expect(links[0]).toHaveTextContent('uid:/aaa');
        expect(links[1]).toHaveTextContent('Les anneaux de Saturne');
    });

    it('shows the uri once for a document without title', () => {
        renderPanel([{ uri: 'uid:/x', title: null }]);
        expect(screen.getAllByText('uid:/x')).toHaveLength(1);
    });

    it('keeps only divs directly in the dialog, so a theme painting its other children leaves the list alone', () => {
        renderPanel([{ uri: 'uid:/x', title: 'X' }]);
        const dialog = screen.getByRole('dialog');
        expect(
            Array.from(dialog.children).map((child) => child.tagName),
        ).toEqual(['DIV']);
        expect(within(dialog).getByRole('list')).toBeVisible();
    });

    it('renders nothing without anchor', () => {
        renderPanel([{ uri: 'uid:/x', title: 'X' }], null);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
