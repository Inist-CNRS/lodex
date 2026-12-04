import { act, render as rtlRender, screen } from '@testing-library/react';
import { MemoryRouter, Route, Switch } from 'react-router-dom';

import { Wrapper, getStore, render, userEvent } from '../test-utils';
import { createSubresourceOptimistic } from './index';
import { SubresourceIndex } from './SubresourceIndex';

const renderIndex = (subresources: object[]) =>
    render(
        <MemoryRouter initialEntries={['/display/document/subresource']}>
            <Switch>
                <Route exact path="/display/document/subresource">
                    <SubresourceIndex />
                </Route>
                <Route
                    path="*"
                    render={({ location }) => <p>shown: {location.pathname}</p>}
                />
            </Switch>
        </MemoryRouter>,
        {
            initialState: {
                subresource: {
                    error: null,
                    initialized: true,
                    loading: false,
                    subresources,
                },
            },
        },
    );

describe('SubresourceIndex', () => {
    it('opens the first subresource by name', () => {
        renderIndex([
            { _id: 'z1', name: 'Zeta', path: 'z', identifier: null },
            { _id: 'a1', name: 'Alpha', path: 'a', identifier: null },
        ]);

        expect(
            screen.getByText('shown: /display/document/subresource/a1'),
        ).toBeInTheDocument();
    });

    it('explains subresources and offers to create one when there is none', async () => {
        renderIndex([]);

        expect(screen.getByText('subresource_empty_title')).toBeInTheDocument();
        await userEvent.click(
            screen.getByRole('button', { name: 'new_subresource' }),
        );
        expect(
            screen.getByRole('dialog', { name: 'new_subresource' }),
        ).toBeInTheDocument();
    });

    it('stays on the dialog while the first subresource is being created', async () => {
        const store = getStore({
            subresource: {
                error: null,
                initialized: true,
                loading: false,
                subresources: [],
            },
        });
        rtlRender(
            <Wrapper store={store}>
                <MemoryRouter
                    initialEntries={['/display/document/subresource']}
                >
                    <Switch>
                        <Route exact path="/display/document/subresource">
                            <SubresourceIndex />
                        </Route>
                        <Route
                            path="*"
                            render={({ location }) => (
                                <p>shown: {location.pathname}</p>
                            )}
                        />
                    </Switch>
                </MemoryRouter>
            </Wrapper>,
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'new_subresource' }),
        );

        act(() => {
            store.dispatch(
                createSubresourceOptimistic({
                    _id: 'a1',
                    name: 'Alpha',
                    path: 'a',
                    identifier: null,
                }),
            );
        });

        expect(
            screen.getByRole('dialog', { name: 'new_subresource' }),
        ).toBeInTheDocument();
        expect(screen.queryByText(/^shown:/)).not.toBeInTheDocument();
    });
});
