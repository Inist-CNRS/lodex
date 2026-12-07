import { act, fireEvent, render, within } from '@testing-library/react';
// @ts-expect-error TS7016
import { StyleSheetTestUtils } from 'aphrodite';
import {
    loadFieldSuccess,
    saveFieldSuccess,
} from '@lodex/frontend-common/fields/reducer';

import fieldApi from '../api/field';
import { toast } from '@lodex/common';
import { Wrapper, getStore } from '../test-utils';
import SearchForm from './SearchForm';

// the page itself, connected to a real store, without the initial loads
jest.mock('../withInitialData', () => (component: unknown) => component);
jest.mock('../api/field', () => ({
    patchSearchableFields: jest.fn(),
    patchField: jest.fn(),
}));
jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));
jest.mock('@lodex/frontend-common/fetch/fetch', () =>
    jest.fn(() => new Promise(() => {})),
);

beforeEach(() => {
    StyleSheetTestUtils.suppressStyleInjection();
    jest.mocked(fieldApi.patchSearchableFields).mockReset();
    jest.mocked(fieldApi.patchField).mockReset();
});
afterEach(() => StyleSheetTestUtils.clearBufferAndResumeStyleInjection());

const fields = [
    { _id: '1', label: 'abstract', name: 'abstract', scope: 'collection' },
    { _id: '2', label: 'test2', name: 'test2', scope: 'collection' },
];

const checkbox = (container: HTMLElement, label: string, testId: string) =>
    within(
        within(
            container.querySelector(
                `tr[data-field-label="${label}"]`,
            ) as HTMLElement,
        ).getByTestId(testId),
    ).getByRole('checkbox') as HTMLInputElement;

const flush = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
    });

const renderPage = () => {
    const store = getStore();
    store.dispatch(loadFieldSuccess(fields));
    // like the real api: a successful save dispatches saveFieldSuccess
    jest.mocked(fieldApi.patchSearchableFields).mockImplementation(async () => {
        store.dispatch(saveFieldSuccess());
        return { ok: true };
    });
    const { container } = render(
        <Wrapper store={store}>
            <SearchForm />
        </Wrapper>,
    );
    return container;
};

describe('SearchForm with the store', () => {
    it('keeps a saved searchable field checked and sends it with the next one', async () => {
        const container = renderPage();

        fireEvent.click(checkbox(container, 'abstract', 'toggle-searchable'));
        await flush();
        expect(
            checkbox(container, 'abstract', 'toggle-searchable').checked,
        ).toBe(true);

        fireEvent.click(checkbox(container, 'test2', 'toggle-searchable'));
        await flush();

        const sentNames = jest
            .mocked(fieldApi.patchSearchableFields)
            .mock.calls.map(([sent]) =>
                (sent as { name: string }[]).map(({ name }) => name),
            );
        expect(sentNames).toEqual([['abstract'], ['abstract', 'test2']]);
    });

    it('unchecks the field again and warns when the save fails', async () => {
        const container = renderPage();
        jest.mocked(fieldApi.patchSearchableFields).mockResolvedValue(null);

        fireEvent.click(checkbox(container, 'abstract', 'toggle-searchable'));
        await flush();

        expect(
            checkbox(container, 'abstract', 'toggle-searchable').checked,
        ).toBe(false);
        expect(toast).toHaveBeenCalledWith('searchable_error', {
            type: 'error',
        });
    });

    it('keeps a saved facet checked after a searchable save', async () => {
        jest.mocked(fieldApi.patchField).mockResolvedValue({ ok: true });
        const container = renderPage();

        fireEvent.click(checkbox(container, 'abstract', 'toggle-facet'));
        await flush();
        fireEvent.click(checkbox(container, 'test2', 'toggle-searchable'));
        await flush();

        expect(checkbox(container, 'abstract', 'toggle-facet').checked).toBe(
            true,
        );
    });

    it('disables the search column while a searchable save is running', async () => {
        const container = renderPage();
        let finishSave: (value: unknown) => void = () => {};
        jest.mocked(fieldApi.patchSearchableFields).mockImplementation(
            () =>
                new Promise((resolve) => {
                    finishSave = resolve;
                }),
        );

        fireEvent.click(checkbox(container, 'abstract', 'toggle-searchable'));

        expect(checkbox(container, 'test2', 'toggle-searchable').disabled).toBe(
            true,
        );
        await act(async () => finishSave({ ok: true }));
        expect(checkbox(container, 'test2', 'toggle-searchable').disabled).toBe(
            false,
        );
    });

    it('rolls back only the facet whose save failed', async () => {
        let failFirstSave: (value: unknown) => void = () => {};
        jest.mocked(fieldApi.patchField)
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        failFirstSave = resolve;
                    }),
            )
            .mockResolvedValueOnce({ ok: true });
        const container = renderPage();

        fireEvent.click(checkbox(container, 'abstract', 'toggle-facet'));
        fireEvent.click(checkbox(container, 'test2', 'toggle-facet'));
        await flush();
        await act(async () => failFirstSave(null));

        expect(checkbox(container, 'abstract', 'toggle-facet').checked).toBe(
            false,
        );
        expect(checkbox(container, 'test2', 'toggle-facet').checked).toBe(true);
    });
});
