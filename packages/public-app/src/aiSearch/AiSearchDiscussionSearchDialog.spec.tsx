import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchDiscussionSearchDialog } from './AiSearchDiscussionSearchDialog';
import type { StoredDiscussion } from './aiSearchStorage';

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());

const mockFetch = fetch as unknown as jest.Mock;

const question = (id: string, content: string) => ({
    id,
    role: 'user',
    content,
    createdAt: '',
});

const stored: StoredDiscussion[] = [
    { id: 'a', title: 'Combien d’IVG', createdAt: '2026-12-08T10:00:00.000Z' },
    { id: 'b', title: '', createdAt: '2026-12-01T10:00:00.000Z' },
];

// answers each POST with the messages of the asked discussions
const setupApi = (byId: Record<string, object[]>) =>
    mockFetch.mockImplementation(async (request: any) => {
        const { ids } = JSON.parse(request.body);
        return {
            response: {
                discussions: ids
                    .filter((id: string) => byId[id])
                    .map((id: string) => ({
                        discussionId: id,
                        messages: byId[id],
                    })),
            },
        };
    });

const setup = (
    props: Partial<Parameters<typeof AiSearchDiscussionSearchDialog>[0]> = {},
) => {
    const handlers = { onClose: jest.fn(), onSelect: jest.fn() };
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
        logger: { log: () => {}, warn: console.warn, error: () => {} },
    });
    const ui = (open: boolean, discussions = props.discussions ?? stored) => (
        <TestI18N>
            <QueryClientProvider client={queryClient}>
                <AiSearchDiscussionSearchDialog
                    {...handlers}
                    {...props}
                    open={open}
                    discussions={discussions}
                />
            </QueryClientProvider>
        </TestI18N>
    );
    const view = render(ui(true));
    return {
        ...handlers,
        setOpen: (open: boolean) => view.rerender(ui(open)),
        // the list of the browser changing while the popup is open
        setDiscussions: (discussions: StoredDiscussion[]) =>
            view.rerender(ui(true, discussions)),
    };
};

const field = () =>
    screen.getByRole('textbox', { name: 'ai_search_search_placeholder' });

describe('AiSearchDiscussionSearchDialog', () => {
    beforeEach(() => {
        mockFetch.mockReset();
        setupApi({
            a: [question('m1', 'Combien d’IVG en 2020 ?')],
            b: [question('m2', 'Les IVG par région')],
        });
    });

    it('names the popup for screen readers', () => {
        setup();

        expect(
            screen.getByRole('dialog', {
                name: 'ai_search_search_discussions',
            }),
        ).toBeInTheDocument();
    });

    it('focuses the search field on opening', async () => {
        setup();

        await waitFor(() => expect(field()).toHaveFocus());
    });

    // the popup keeps its height while the discussions load
    it('shows no loading before the visitor searches', () => {
        mockFetch.mockImplementation(() => new Promise(() => {}));
        setup();

        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    it('names the loading for screen readers, once the visitor searches', async () => {
        mockFetch.mockImplementation(() => new Promise(() => {}));
        setup();

        await userEvent.type(field(), 'ivg');

        expect(
            screen.getByRole('progressbar', { name: 'loading' }),
        ).toBeInTheDocument();
    });

    it('shows nothing below 2 characters', async () => {
        setup();

        await userEvent.type(field(), 'i');

        expect(screen.queryByRole('button')).not.toBeInTheDocument();
        expect(
            screen.queryByText('ai_search_search_no_result'),
        ).not.toBeInTheDocument();
    });

    it('lists the matching messages with their discussion title', async () => {
        setup();

        await userEvent.type(field(), 'ivg');

        const buttons = await screen.findAllByRole('button');
        expect(buttons).toHaveLength(2);
        expect(
            within(buttons[0]).getByText('Combien d’IVG', {
                selector: 'p, span',
                ignore: 'strong',
            }),
        ).toBeInTheDocument();
        expect(
            within(buttons[1]).getByText('ai_search_untitled_discussion'),
        ).toBeInTheDocument();
        expect(
            within(buttons[0]).getAllByText('IVG', { selector: 'strong' }),
        ).not.toHaveLength(0);
    });

    it('skips a discussion the server does not return', async () => {
        setupApi({ a: [question('m1', 'Combien d’IVG en 2020 ?')] });
        setup({
            discussions: [
                stored[0],
                { id: 'gone', title: 'Gone', createdAt: '' },
            ],
        });

        await userEvent.type(field(), 'ivg');

        expect(await screen.findAllByRole('button')).toHaveLength(1);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('says when nothing matches', async () => {
        setup();

        await userEvent.type(field(), 'zz');

        expect(
            await screen.findByText('ai_search_search_no_result'),
        ).toBeInTheDocument();
    });

    it('says when there are more results', async () => {
        setupApi({
            a: Array.from({ length: 51 }, (_, i) =>
                question(`m${i}`, `message ivg ${i}`),
            ),
        });
        setup();

        await userEvent.type(field(), 'ivg');

        expect(await screen.findAllByRole('button')).toHaveLength(50);
        expect(screen.getByText('ai_search_search_more')).toBeInTheDocument();
    });

    it('says when the discussions could not be loaded', async () => {
        mockFetch.mockResolvedValue({ error: new Error('boom') });
        setup();

        await userEvent.type(field(), 'ivg');

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'ai_search_search_error',
        );
    });

    it('calls onSelect with the discussion, the message and the words', async () => {
        const { onSelect, onClose } = setup();
        await userEvent.type(field(), 'IVG 2020');

        await userEvent.click((await screen.findAllByRole('button'))[0]);

        expect(onSelect).toHaveBeenCalledWith('a', 'm1', ['ivg', '2020']);
        expect(onClose).toHaveBeenCalled();
    });

    it('loads the discussions again at each opening', async () => {
        const { setOpen } = setup();
        await userEvent.type(field(), 'ivg');
        await screen.findAllByRole('button');
        expect(mockFetch).toHaveBeenCalledTimes(1);

        setOpen(false);
        await waitFor(() =>
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
        );
        setupApi({
            a: [
                question('m1', 'Combien d’IVG en 2020 ?'),
                question('m3', 'Autre IVG'),
            ],
        });
        setOpen(true);
        await userEvent.type(field(), 'ivg');

        expect(await screen.findAllByRole('button')).toHaveLength(2);
        expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('shows no result of the previous opening while it loads again', async () => {
        const { setOpen } = setup();
        await userEvent.type(field(), 'ivg');
        await screen.findAllByRole('button');
        setOpen(false);
        await waitFor(() =>
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
        );
        mockFetch.mockImplementation(() => new Promise(() => {}));

        setOpen(true);
        await userEvent.type(field(), 'ivg');

        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('starts empty at each opening', async () => {
        const { setOpen } = setup();
        await userEvent.type(field(), 'ivg');
        setOpen(false);
        await waitFor(() =>
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
        );

        setOpen(true);

        expect(field()).toHaveValue('');
    });

    // a disabled query without data says it is loading (react-query v4)
    it('says nothing matches once no discussion is listed anymore', async () => {
        const { setDiscussions } = setup();
        await userEvent.type(field(), 'ivg');
        await screen.findAllByRole('button');

        // the last discussions deleted in another tab
        setDiscussions([]);

        expect(
            await screen.findByText('ai_search_search_no_result'),
        ).toBeInTheDocument();
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    it('keeps the results while the discussions listed change', async () => {
        const { setDiscussions } = setup();
        await userEvent.type(field(), 'ivg');
        await screen.findAllByRole('button');
        mockFetch.mockImplementation(() => new Promise(() => {}));

        // a discussion added in another tab
        setDiscussions([
            ...stored,
            { id: 'c', title: 'Autre', createdAt: '2026-12-09T10:00:00.000Z' },
        ]);

        expect(screen.getAllByRole('button')).toHaveLength(2);
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });
});
