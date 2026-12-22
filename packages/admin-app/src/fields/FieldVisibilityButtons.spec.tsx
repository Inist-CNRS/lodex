import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import userEvent from '@testing-library/user-event';
import {
    loadField,
    saveFieldSuccess,
} from '@lodex/frontend-common/fields/reducer';
import { toast } from '@lodex/common';
import fieldApi from '../api/field';
import { FieldVisibilityButtons } from './FieldVisibilityButtons';

jest.mock('../api/field', () => ({
    patchFieldVisibility: jest.fn(),
}));

jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));

const fields = [
    { _id: '1', name: 'title', scope: 'document', display: true },
    { _id: '2', name: 'year', scope: 'document', display: false },
    { _id: '3', name: 'type', scope: 'document', display: true },
    { _id: '4', name: 'other', scope: 'dataset', display: true },
];

const setup = (selectedFields: string[], loading = false) => {
    const state = {
        fields: {
            list: fields.map(({ name }) => name),
            byName: Object.fromEntries(
                fields.map((field) => [field.name, field]),
            ),
            loading,
        },
    };
    const store = createStore(() => state);
    const dispatch = jest.spyOn(store, 'dispatch');

    render(
        <Provider store={store}>
            <TestI18N>
                <FieldVisibilityButtons
                    selectedFields={selectedFields}
                    filter="document"
                />
            </TestI18N>
        </Provider>,
    );
    return dispatch;
};

const hide = () => screen.getByRole('button', { name: 'hide_selected_fields' });
const show = () => screen.getByRole('button', { name: 'show_selected_fields' });

describe('FieldVisibilityButtons', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(fieldApi.patchFieldVisibility).mockResolvedValue(true);
    });

    it('does not display actions without a selection', () => {
        setup([]);
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('disables the action that would not change the selection', () => {
        setup(['title', 'type']);
        expect(hide()).toBeEnabled();
        expect(show()).toBeDisabled();
    });

    it('hides only the selected visible fields with one request and one save notification', async () => {
        const dispatch = setup(['title', 'year', 'type', 'other']);

        await userEvent.click(hide());

        await waitFor(() => {
            expect(fieldApi.patchFieldVisibility).toHaveBeenCalledTimes(1);
            expect(fieldApi.patchFieldVisibility).toHaveBeenCalledWith(
                ['1', '3'],
                false,
            );
            expect(dispatch).toHaveBeenCalledWith(saveFieldSuccess());
            expect(dispatch).toHaveBeenCalledWith(loadField());
        });
        expect(
            dispatch.mock.calls.filter(
                ([action]) => action.type === saveFieldSuccess().type,
            ),
        ).toHaveLength(1);
    });

    it('shows only selected hidden fields', async () => {
        setup(['title', 'year']);

        await userEvent.click(show());

        expect(fieldApi.patchFieldVisibility).toHaveBeenCalledWith(['2'], true);
    });

    it('disables both actions while fields are loading', () => {
        setup(['title', 'year'], true);
        expect(hide()).toBeDisabled();
        expect(show()).toBeDisabled();
    });

    it('disables both actions while the update is pending', async () => {
        let finish!: (value: boolean) => void;
        jest.mocked(fieldApi.patchFieldVisibility).mockImplementation(
            () =>
                new Promise((resolve) => {
                    finish = resolve;
                }),
        );
        setup(['title', 'year']);

        await userEvent.click(hide());
        expect(hide()).toBeDisabled();
        expect(show()).toBeDisabled();
        finish(true);
        await waitFor(() => expect(hide()).toBeEnabled());
    });

    it('reports an error and does not trigger publication when the update fails', async () => {
        jest.mocked(fieldApi.patchFieldVisibility).mockResolvedValue(false);
        const dispatch = setup(['title']);

        await userEvent.click(hide());

        await waitFor(() => {
            expect(toast).toHaveBeenCalledWith('field_visibility_error', {
                type: 'error',
            });
            expect(dispatch).toHaveBeenCalledWith(loadField());
        });
        expect(dispatch).not.toHaveBeenCalledWith(saveFieldSuccess());
    });
});
