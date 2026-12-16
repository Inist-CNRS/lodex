import { act, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchDiscussionsNav } from './AiSearchDiscussionsNav';

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());

const mockFetch = fetch as unknown as jest.Mock;

const discussions = [
    {
        id: 'b',
        title: 'Combien y a-t-il d’IVG',
        createdAt: '2026-12-08T10:00:00.000Z',
    },
    { id: 'a', title: '', createdAt: '2026-12-01T10:00:00.000Z' },
];

const setWideScreen = (wide: boolean) => {
    window.matchMedia = ((query: string) => ({
        matches: wide,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
    })) as any;
};

const renderNav = (
    props: Partial<Parameters<typeof AiSearchDiscussionsNav>[0]> = {},
) => {
    const handlers = {
        onNew: jest.fn(),
        onOpen: jest.fn(),
        onRename: jest.fn(),
        onDelete: jest.fn().mockResolvedValue(undefined),
        onExport: jest.fn(),
        onOpenMessage: jest.fn(),
    };
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
        logger: { log: () => {}, warn: console.warn, error: () => {} },
    });
    render(
        <TestI18N>
            <QueryClientProvider client={queryClient}>
                <AiSearchDiscussionsNav
                    discussions={discussions}
                    openId="b"
                    {...handlers}
                    {...props}
                />
            </QueryClientProvider>
        </TestI18N>,
    );
    return { ...handlers, ...props };
};

const findPopup = () =>
    screen.findByRole('dialog', { name: 'ai_search_search_discussions' });

const findSearchField = () =>
    screen.findByRole('textbox', { name: 'ai_search_search_placeholder' });

const COUNT = 'ai_search_discussions+{"smart_count":2}';

const clickExport = () =>
    userEvent.click(
        screen.getByRole('menuitem', { name: 'ai_search_export_discussion' }),
    );

const openActions = async (title: string) => {
    const row = screen.getByText(title).closest('li') as HTMLElement;
    await userEvent.click(
        within(row).getByRole('button', {
            name: 'ai_search_discussion_actions',
        }),
    );
};

describe('AiSearchDiscussionsNav', () => {
    const originalMatchMedia = window.matchMedia;
    beforeEach(() => {
        setWideScreen(true);
        mockFetch.mockReset();
        mockFetch.mockImplementation(async (request: any) => {
            const { ids } = JSON.parse(request.body);
            return {
                response: {
                    discussions: ids.map((id: string) => ({
                        discussionId: id,
                        messages: [
                            {
                                id: 'm1',
                                role: 'user',
                                content: 'Combien d’IVG en 2020 ?',
                                createdAt: '',
                            },
                        ],
                    })),
                },
            };
        });
    });
    afterEach(() => {
        window.matchMedia = originalMatchMedia;
    });

    // sticky, not fixed: a fixed column covered the header that some themes
    // put above the page
    it('scrolls with the page until the top of the screen, below the header of the theme', () => {
        renderNav();

        expect(
            getComputedStyle(
                screen.getByRole('navigation', {
                    name: 'ai_search_discussions_nav',
                }),
            ).position,
        ).toBe('sticky');
    });

    it('starts a new discussion', async () => {
        const { onNew } = renderNav();

        await userEvent.click(
            screen.getByRole('button', { name: 'ai_search_new_discussion' }),
        );

        expect(onNew).toHaveBeenCalled();
    });

    it('offers to search the discussions below the new discussion button', () => {
        renderNav();

        const newDiscussion = screen.getByRole('button', {
            name: 'ai_search_new_discussion',
        });
        const search = screen.getByRole('button', {
            name: 'ai_search_search',
        });
        expect(
            newDiscussion.compareDocumentPosition(search) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('hides the search when there is no discussion', () => {
        renderNav({ discussions: [] });

        expect(
            screen.queryByRole('button', {
                name: 'ai_search_search',
            }),
        ).toBeNull();
    });

    it('opens the search popup', async () => {
        renderNav();

        await userEvent.click(
            screen.getByRole('button', {
                name: 'ai_search_search',
            }),
        );

        expect(await findPopup()).toBeVisible();
    });

    it('opens the message chosen in the popup', async () => {
        const { onOpenMessage } = renderNav();
        await userEvent.click(
            screen.getByRole('button', {
                name: 'ai_search_search',
            }),
        );
        await userEvent.type(await findSearchField(), 'ivg');

        // the rest of the page is hidden from the accessibility tree
        await userEvent.click((await screen.findAllByRole('button'))[0]);

        expect(onOpenMessage).toHaveBeenCalledWith('b', 'm1', ['ivg']);
    });

    it('lists the discussions with their count', () => {
        renderNav();

        expect(screen.getByText(COUNT)).toBeVisible();
        expect(screen.getByText('Combien y a-t-il d’IVG')).toBeVisible();
        expect(screen.getByText('ai_search_untitled_discussion')).toBeVisible();
    });

    it('hides the list when there is no discussion', () => {
        renderNav({ discussions: [] });

        expect(screen.queryByText(/ai_search_discussions\+/)).toBeNull();
    });

    it('marks the open discussion', () => {
        renderNav();

        expect(
            screen.getByRole('button', { name: 'Combien y a-t-il d’IVG' }),
        ).toHaveAttribute('aria-current', 'page');
        expect(
            screen.getByRole('button', {
                name: 'ai_search_untitled_discussion',
            }),
        ).not.toHaveAttribute('aria-current');
    });

    it('opens a discussion', async () => {
        const { onOpen } = renderNav();

        await userEvent.click(
            screen.getByRole('button', {
                name: 'ai_search_untitled_discussion',
            }),
        );

        expect(onOpen).toHaveBeenCalledWith('a');
    });

    it('collapses and expands the list', async () => {
        renderNav();
        const header = screen.getByRole('button', { name: COUNT });
        expect(header).toHaveAttribute('aria-expanded', 'true');

        await userEvent.click(header);

        expect(header).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() =>
            expect(
                screen.queryByText('Combien y a-t-il d’IVG'),
            ).not.toBeVisible(),
        );

        await userEvent.click(header);

        expect(header).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('Combien y a-t-il d’IVG')).toBeVisible();
    });

    it('keeps the title and divs only directly in the rename dialog', async () => {
        renderNav();
        await openActions('Combien y a-t-il d’IVG');
        await userEvent.click(
            screen.getByRole('menuitem', { name: 'ai_search_rename' }),
        );
        const dialog = screen.getByRole('dialog');
        expect(
            Array.from(dialog.children).map((child) => child.tagName),
        ).toEqual(['H2', 'DIV', 'DIV']);
    });

    it('renames a discussion', async () => {
        const { onRename } = renderNav();

        await openActions('Combien y a-t-il d’IVG');
        await userEvent.click(
            screen.getByRole('menuitem', { name: 'ai_search_rename' }),
        );
        const field = screen.getByRole('textbox');
        expect(field).toHaveValue('Combien y a-t-il d’IVG');

        await userEvent.clear(field);
        await userEvent.type(field, '  IVG par an {Enter}');

        expect(onRename).toHaveBeenCalledWith('b', 'IVG par an');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('keeps the name when the new one is blank', async () => {
        const { onRename } = renderNav();

        await openActions('Combien y a-t-il d’IVG');
        await userEvent.click(
            screen.getByRole('menuitem', { name: 'ai_search_rename' }),
        );
        await userEvent.clear(screen.getByRole('textbox'));
        await userEvent.click(screen.getByRole('button', { name: 'save' }));

        expect(onRename).not.toHaveBeenCalled();
    });

    it('cancels a rename with Escape', async () => {
        const { onRename } = renderNav();

        await openActions('Combien y a-t-il d’IVG');
        await userEvent.click(
            screen.getByRole('menuitem', { name: 'ai_search_rename' }),
        );
        await userEvent.type(screen.getByRole('textbox'), ' bis{Escape}');

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(onRename).not.toHaveBeenCalled();
    });

    it('deletes a discussion once confirmed', async () => {
        const { onDelete } = renderNav();

        await openActions('Combien y a-t-il d’IVG');
        await userEvent.click(screen.getByRole('menuitem', { name: 'delete' }));
        const dialog = screen.getByRole('dialog');
        expect(
            within(dialog).getByText('ai_search_delete_title'),
        ).toBeVisible();
        expect(onDelete).not.toHaveBeenCalled();

        await userEvent.click(
            within(dialog).getByRole('button', { name: 'delete' }),
        );

        expect(onDelete).toHaveBeenCalledWith('b');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('does not delete a discussion when cancelled', async () => {
        const { onDelete } = renderNav();

        await openActions('Combien y a-t-il d’IVG');
        await userEvent.click(screen.getByRole('menuitem', { name: 'delete' }));
        await userEvent.click(screen.getByRole('button', { name: 'cancel' }));

        expect(onDelete).not.toHaveBeenCalled();
    });

    it('shows an error when the deletion fails', async () => {
        renderNav({ onDelete: jest.fn().mockRejectedValue(new Error('down')) });

        await openActions('Combien y a-t-il d’IVG');
        await userEvent.click(screen.getByRole('menuitem', { name: 'delete' }));
        await userEvent.click(
            within(screen.getByRole('dialog')).getByRole('button', {
                name: 'delete',
            }),
        );

        expect(await screen.findByText('ai_search_delete_error')).toBeVisible();
        expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('stays open until a running deletion ends, to show its failure', async () => {
        let fail: (error: Error) => void = () => {};
        renderNav({
            onDelete: jest.fn(
                () =>
                    new Promise<void>((_, reject) => {
                        fail = reject;
                    }),
            ),
        });
        await openActions('Combien y a-t-il d’IVG');
        await userEvent.click(screen.getByRole('menuitem', { name: 'delete' }));
        await userEvent.click(
            within(screen.getByRole('dialog')).getByRole('button', {
                name: 'delete',
            }),
        );

        // a click outside the dialog
        await userEvent.click(
            document.querySelector('.MuiDialog-container') as HTMLElement,
        );
        expect(screen.getByRole('dialog')).toBeVisible();

        await act(async () => fail(new Error('down')));
        expect(await screen.findByText('ai_search_delete_error')).toBeVisible();
    });

    describe('on a narrow screen', () => {
        beforeEach(() => setWideScreen(false));

        it('keeps the button of the drawer below the header of the theme', () => {
            renderNav();

            expect(
                getComputedStyle(
                    screen.getByRole('button', {
                        name: 'ai_search_discussions_open',
                    }),
                ).position,
            ).toBe('sticky');
        });

        it('shows the discussions in a drawer, closed once one is chosen', async () => {
            const { onOpen } = renderNav();
            expect(screen.queryByText('Combien y a-t-il d’IVG')).toBeNull();

            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_discussions_open',
                }),
            );
            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_untitled_discussion',
                }),
            );

            expect(onOpen).toHaveBeenCalledWith('a');
            await waitFor(() =>
                expect(screen.queryByText('Combien y a-t-il d’IVG')).toBeNull(),
            );
        });

        it('closes the drawer and opens the popup', async () => {
            renderNav();

            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_discussions_open',
                }),
            );
            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_search',
                }),
            );

            expect(await findPopup()).toBeVisible();
            await waitFor(() =>
                expect(
                    screen.queryByRole('navigation', {
                        name: 'ai_search_discussions_nav',
                    }),
                ).toBeNull(),
            );
            // still there once the drawer is gone: the drawer gives the
            // focus back to its button as it closes
            expect(
                screen.getByRole('textbox', {
                    name: 'ai_search_search_placeholder',
                }),
            ).toHaveFocus();
        });

        it('closes the drawer when a new discussion starts', async () => {
            const { onNew } = renderNav();

            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_discussions_open',
                }),
            );
            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_new_discussion',
                }),
            );

            expect(onNew).toHaveBeenCalled();
            await waitFor(() =>
                expect(screen.queryByText('Combien y a-t-il d’IVG')).toBeNull(),
            );
        });
    });

    it('exports a discussion from its menu', async () => {
        const { onExport } = renderNav();

        await openActions('Combien y a-t-il d’IVG');
        await clickExport();

        expect(onExport).toHaveBeenCalledWith(discussions[0]);
        await waitFor(() =>
            expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
        );
    });
});
