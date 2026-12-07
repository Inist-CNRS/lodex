import type { ReactNode } from 'react';
import TabGeneral from './TabGeneral.tsx';
import { mount } from 'enzyme';
import { FormProvider, useForm } from 'react-hook-form';
import { MemoryRouter } from 'react-router-dom';
import SourceValueToggle from '../sourceValue/SourceValueToggle';
import { Provider } from 'react-redux';
import { createMemoryHistory } from 'history';
import configureStore from '@lodex/frontend-common/configureStore.ts';
import reducers from '../../reducers.ts';
import { fireEvent, render, screen } from '@testing-library/react';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';

// a new source keeps the operations after it, as the real toggle does
jest.mock('../sourceValue/SourceValueToggle', () => ({
    ...jest.requireActual('../sourceValue/SourceValueToggle'),
    __esModule: true,
    default: function SourceValueToggleMock({
        transformers,
        updateTransformers,
    }: {
        transformers: unknown[];
        updateTransformers: (transformers: unknown[]) => void;
    }) {
        return (
            <button
                onClick={() =>
                    updateTransformers([
                        {
                            operation: 'COLUMN',
                            args: [
                                { name: 'column', type: 'column', value: 'b' },
                            ],
                        },
                        ...transformers.slice(1),
                    ])
                }
            >
                change source
            </button>
        );
    },
}));

describe('TabGeneral', () => {
    // @ts-expect-error TS7017
    global.__DEBUG__ = false;
    const memoryHistory = createMemoryHistory();
    const { store } = configureStore(
        reducers,
        function* sagas() {},
        {},
        memoryHistory,
    );

    const TestForm = ({ children }: { children: ReactNode }) => {
        const form = useForm();
        return <FormProvider {...form}>{children}</FormProvider>;
    };

    const Wrapper = ({ children }: { children: ReactNode }) => (
        <Provider store={store}>
            <MemoryRouter>
                <TestForm>{children}</TestForm>
            </MemoryRouter>
        </Provider>
    );

    describe('SourceValue', () => {
        const defaultProps = {
            subresourceUri: undefined,
            arbitraryMode: false,
        };

        it('should render TabGeneral with all values when is resource field', () => {
            const wrapper = mount(
                <Wrapper>
                    <TabGeneral {...defaultProps} />
                </Wrapper>,
            );
            expect(wrapper.find(SourceValueToggle)).toHaveLength(1);
        });
    });

    it('keeps the settings typed in an operation when the source changes', () => {
        let values: { transformers?: { args: { value: string }[] }[] } = {};
        const FormWithOperation = ({ children }: { children: ReactNode }) => {
            const form = useForm({
                defaultValues: {
                    transformers: [
                        {
                            operation: 'COLUMN',
                            args: [
                                { name: 'column', type: 'column', value: 'a' },
                            ],
                        },
                        {
                            operation: 'SUFFIX',
                            args: [
                                { name: 'with', type: 'string', value: 'x' },
                            ],
                        },
                    ],
                },
            });
            values = form.watch();
            return <FormProvider {...form}>{children}</FormProvider>;
        };
        render(
            <Provider store={store}>
                <MemoryRouter>
                    <TestI18N>
                        <FormWithOperation>
                            <TabGeneral arbitraryMode={false} />
                        </FormWithOperation>
                    </TestI18N>
                </MemoryRouter>
            </Provider>,
        );

        fireEvent.change(screen.getByLabelText('with'), {
            target: { value: 'y' },
        });
        fireEvent.click(screen.getByText('change source'));

        expect(values.transformers?.[1].args[0].value).toBe('y');
        expect(screen.getByLabelText('with')).toHaveValue('y');
    });
});
