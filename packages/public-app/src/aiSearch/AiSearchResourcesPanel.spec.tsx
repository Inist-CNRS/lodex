import { fireEvent, render, screen, within } from '@testing-library/react';
import { createBrowserHistory } from 'history';
import { Router } from 'react-router-dom';
// @ts-expect-error TS7016
import { StyleSheetTestUtils } from 'aphrodite';
import type { AiSearchDocument } from '@lodex/common';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchResourcesPanel } from './AiSearchResourcesPanel';

const documents = [
    { uri: 'uid:/aaa', title: 'Interruption volontaire de grossesse' },
    { uri: 'uid:/bbb', title: 'Les anneaux de Saturne' },
];

const renderPanel = (shown: AiSearchDocument[] = documents) => {
    const props = {
        onClose: jest.fn(),
        onHighlight: jest.fn(),
        onShowInDiscussion: jest.fn(),
        returnFocusRef: { current: null },
    };
    render(
        <Router history={createBrowserHistory({ basename: '/instance/t1' })}>
            <TestI18N>
                <button>outside</button>
                <AiSearchResourcesPanel open documents={shown} {...props} />
            </TestI18N>
        </Router>,
    );
    return props;
};

const rows = () => screen.getAllByRole('listitem');

describe('AiSearchResourcesPanel', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());

    it('counts the cited resources', () => {
        renderPanel();
        // TestI18N returns the key followed by its options
        expect(
            screen.getByText('ai_search_cited_count+{"smart_count":2}'),
        ).toBeVisible();
    });

    it('shows each resource as a card with no unfold arrow', () => {
        renderPanel();
        expect(document.querySelectorAll('.search-result')).toHaveLength(2);
        expect(
            screen.queryByRole('button', { name: 'resource_card_expand' }),
        ).toBeNull();
    });

    // jsdom drops -webkit-line-clamp: a clamped title is a -webkit-box
    it('shows the whole title, the card having no unfold arrow', () => {
        renderPanel();
        expect(
            screen.getByText('Interruption volontaire de grossesse'),
        ).not.toHaveStyle({ display: '-webkit-box' });
    });

    it('lists resources that carry a ref, as the routine returns them', () => {
        renderPanel([{ uri: 'uid:/aaa', title: 'Saturne', ref: 'uid:/aaa' }]);
        expect(screen.getByRole('link')).toHaveTextContent('Saturne');
    });

    it('lists each resource with its title, uri and a link in a new tab', () => {
        renderPanel();
        expect(
            screen.getByRole('heading', { name: 'ai_search_cited_sources' }),
        ).toBeVisible();
        const links = screen.getAllByRole('link');
        expect(links).toHaveLength(2);
        expect(links[0]).toHaveAttribute('href', '/instance/t1/uid:/aaa');
        expect(links[0]).toHaveAttribute('target', '_blank');
        expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');
        expect(links[0]).toHaveTextContent(
            'Interruption volontaire de grossesse',
        );
        expect(links[0]).toHaveTextContent('uid:/aaa');
    });

    it('highlights a resource while its row is hovered', () => {
        const { onHighlight } = renderPanel();
        fireEvent.pointerEnter(rows()[0]);
        expect(onHighlight).toHaveBeenLastCalledWith('uid:/aaa');
        fireEvent.pointerLeave(rows()[0]);
        expect(onHighlight).toHaveBeenLastCalledWith(null);
    });

    it('highlights a resource while its row has the focus', () => {
        const { onHighlight } = renderPanel();
        const row = rows()[0];
        const link = within(row).getByRole('link');
        const show = within(row).getByRole('button', {
            name: 'ai_search_show_in_discussion',
        });
        fireEvent.focus(link);
        expect(onHighlight).toHaveBeenLastCalledWith('uid:/aaa');
        fireEvent.blur(link, { relatedTarget: show });
        fireEvent.focus(show, { relatedTarget: link });
        expect(onHighlight).not.toHaveBeenCalledWith(null);
        fireEvent.blur(show, {
            relatedTarget: screen.getByRole('button', { name: 'outside' }),
        });
        expect(onHighlight).toHaveBeenLastCalledWith(null);
    });

    it('shows a resource in the discussion from an icon', () => {
        renderPanel();
        expect(rows()[0]).not.toHaveTextContent('ai_search_show_in_discussion');
    });

    it('shows a resource in the discussion', () => {
        const { onShowInDiscussion } = renderPanel();
        fireEvent.click(
            within(rows()[1]).getByRole('button', {
                name: 'ai_search_show_in_discussion',
            }),
        );
        expect(onShowInDiscussion).toHaveBeenCalledWith('uid:/bbb');
    });

    it('falls back to the focused row when the mouse leaves another row', () => {
        const { onHighlight } = renderPanel();
        fireEvent.focus(within(rows()[0]).getByRole('link'));
        fireEvent.pointerEnter(rows()[1]);
        expect(onHighlight).toHaveBeenLastCalledWith('uid:/bbb');
        fireEvent.pointerLeave(rows()[1]);
        expect(onHighlight).toHaveBeenLastCalledWith('uid:/aaa');
    });

    it('closes on Escape', () => {
        const { onClose } = renderPanel();
        fireEvent.keyDown(within(rows()[0]).getByRole('link'), {
            key: 'Escape',
        });
        expect(onClose).toHaveBeenCalled();
    });

    it('closes', () => {
        const { onClose } = renderPanel();
        fireEvent.click(
            screen.getByRole('button', { name: 'ai_search_close_resources' }),
        );
        expect(onClose).toHaveBeenCalled();
    });
});
