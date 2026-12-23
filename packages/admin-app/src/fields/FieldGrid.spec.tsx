import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { createStore } from 'redux';
import { toast } from '@lodex/common';
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import fieldApi from '../api/field';
import { FieldGrid, getEditFieldRedirectUrl } from './FieldGrid';

jest.mock('../api/field', () => ({
    duplicateField: jest.fn(),
    patchFieldVisibility: jest.fn(),
}));

// the drag and drop layout loops forever in jsdom, and is not what is tested here
jest.mock('react-grid-layout', () => ({
    __esModule: true,
    default: ({ children }: { children: React.ReactNode }) => (
        <div>{children}</div>
    ),
}));

jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));

const fields = [
    {
        _id: '1',
        name: 'title',
        label: 'Title',
        scope: 'document',
        display: true,
    },
    {
        _id: '2',
        name: 'year',
        label: 'Year',
        scope: 'document',
        display: false,
    },
];

const setup = () => {
    const state = {
        fields: {
            list: fields.map(({ name }) => name),
            byName: Object.fromEntries(
                fields.map((field) => [field.name, field]),
            ),
            loading: false,
        },
    };
    const store = createStore(() => state);
    const dispatch = jest.spyOn(store, 'dispatch');

    render(
        <Provider store={store}>
            <MemoryRouter>
                <TestI18N>
                    <FieldGrid
                        filter="document"
                        selectedFields={[]}
                        toggleSelectedField={() => {}}
                    />
                </TestI18N>
            </MemoryRouter>
        </Provider>,
    );
    return dispatch;
};

describe('FieldGrid visibility toggle', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(fieldApi.patchFieldVisibility).mockResolvedValue(true);
    });

    it.each([
        ['hide-Title', '1', false],
        ['show-Year', '2', true],
    ])(
        '%s switches the visibility of this field only',
        async (label, id, display) => {
            const dispatch = setup();

            await userEvent.click(screen.getByRole('button', { name: label }));

            expect(fieldApi.patchFieldVisibility).toHaveBeenCalledWith(
                [id],
                display,
            );
            await waitFor(() =>
                expect(dispatch).toHaveBeenCalledWith(loadField()),
            );
        },
    );

    it('reports a failed update', async () => {
        jest.mocked(fieldApi.patchFieldVisibility).mockResolvedValue(false);
        setup();

        await userEvent.click(
            screen.getByRole('button', { name: 'hide-Title' }),
        );

        await waitFor(() =>
            expect(toast).toHaveBeenCalledWith('field_visibility_error', {
                type: 'error',
            }),
        );
    });
});

describe('getEditFieldRedirectUrl', () => {
    it.each([
        ['dataset', {}, '/display/dataset/edit/abcd'],
        ['document', {}, '/display/document/main/edit/abcd'],
        [
            'document',
            { subresourceId: 's1' },
            '/display/document/subresource/s1/edit/abcd',
        ],
        ['page', { pageId: 'p1' }, '/display/pages/p1/edit/abcd'],
    ])('should open a field of the scope %s %j', (scope, owner, url) => {
        expect(getEditFieldRedirectUrl('abcd', scope, owner)).toBe(url);
    });
});
