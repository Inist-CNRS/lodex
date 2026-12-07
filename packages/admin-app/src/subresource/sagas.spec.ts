import { runSaga } from 'redux-saga';

import { Overview } from '@lodex/common';
import fetchSaga from '@lodex/frontend-common/fetch/fetchSaga';
import { LOAD_FIELD } from '@lodex/frontend-common/fields/reducer';
import { PUBLISH } from '../publish';
import {
    handleCreateSubresource,
    handleDeleteSubresource,
    type CreateSubresourcePayload,
    watchCreateSubresource,
} from './sagas';
import { takeEvery } from 'redux-saga/effects';
import reducer, {
    CREATE_SUBRESOURCE,
    DELETE_SUBRESOURCE_OPTIMISTIC,
    initialState,
    LOAD_SUBRESOURCES,
} from './index';

jest.mock('@lodex/frontend-common/fetch/fetchSaga', () => jest.fn());

const mockedFetch = fetchSaga as unknown as jest.Mock;

type Request = { url: string; method: string; body?: string };

// answers the API calls, failing those for which `fails` is true
const answer =
    (
        fails: (url: string, body: Record<string, unknown>) => boolean = () =>
            false,
    ) =>
    ({ url, method, body }: Request) => {
        const parsed = body ? JSON.parse(body) : {};
        if (fails(url, parsed)) {
            return { error: new Error(`${method} ${url} failed`) };
        }
        if (url === '/api/subresource') {
            return { response: { _id: 'sr1', ...parsed } };
        }
        if (url === '/api/field') {
            return { response: { _id: `f-${parsed.label}`, ...parsed } };
        }
        return { response: {} };
    };

const run = async (
    payload: CreateSubresourcePayload,
    state: Record<string, unknown> = {},
) => {
    const dispatched: { type: string; payload?: unknown }[] = [];
    await runSaga(
        {
            dispatch: (action: { type: string }) => dispatched.push(action),
            getState: () => ({
                user: { token: 'token' },
                publication: { published: false },
                configTenant: { configTenant: {} },
                fields: { byName: {}, list: [] },
                ...state,
            }),
        },
        handleCreateSubresource,
        { payload },
    ).toPromise();
    return dispatched;
};

const calls = () =>
    mockedFetch.mock.calls.map(([{ url, method, body }]: [Request]) => ({
        url,
        method,
        body: body ? JSON.parse(body) : undefined,
    }));

const resource = { name: 'Authors', path: 'authors', identifier: 'id' };

describe('handleCreateSubresource', () => {
    beforeEach(() => {
        mockedFetch.mockReset();
    });

    it('creates the subresource, its fields in order, then the title', async () => {
        mockedFetch.mockImplementation(answer());
        const onDone = jest.fn();
        const onError = jest.fn();

        const dispatched = await run({
            resource,
            fields: ['id', 'name'],
            titleField: 'name',
            onDone,
            onError,
        });

        expect(calls()).toEqual([
            { url: '/api/subresource', method: 'POST', body: resource },
            expect.objectContaining({
                url: '/api/field',
                body: expect.objectContaining({
                    label: 'id',
                    position: 0,
                    subresourceId: 'sr1',
                }),
            }),
            expect.objectContaining({
                url: '/api/field',
                body: expect.objectContaining({ label: 'name', position: 1 }),
            }),
            {
                url: '/api/field/overview',
                method: 'PATCH',
                body: {
                    _id: 'f-name',
                    overview: Overview.SUBRESOURCE_TITLE,
                    subresourceId: 'sr1',
                },
            },
        ]);
        expect(onDone).toHaveBeenCalledWith({
            id: 'sr1',
            missingFields: [],
            titleMissing: false,
        });
        expect(onError).not.toHaveBeenCalled();
        const types = dispatched.map(({ type }) => type);
        expect(types).toContain(LOAD_FIELD);
        expect(types).toContain(LOAD_SUBRESOURCES);
        expect(types).not.toContain(PUBLISH);
    });

    it('stops at the first failed field', async () => {
        mockedFetch.mockImplementation(
            answer((url, body) => url === '/api/field' && body.label === 'id'),
        );
        const onDone = jest.fn();

        await run({
            resource,
            fields: ['id', 'name'],
            titleField: 'name',
            onDone,
            onError: jest.fn(),
        });

        expect(calls().map(({ url }) => url)).toEqual([
            '/api/subresource',
            '/api/field',
        ]);
        expect(onDone).toHaveBeenCalledWith({
            id: 'sr1',
            missingFields: ['id', 'name'],
            titleMissing: true,
        });
    });

    it('reports the title missing when it is not saved', async () => {
        mockedFetch.mockImplementation(
            answer((url) => url === '/api/field/overview'),
        );
        const onDone = jest.fn();

        await run({
            resource,
            fields: ['name'],
            titleField: 'name',
            onDone,
            onError: jest.fn(),
        });

        expect(onDone).toHaveBeenCalledWith({
            id: 'sr1',
            missingFields: [],
            titleMissing: true,
        });
    });

    it('calls onError and nothing else when the subresource is not created', async () => {
        mockedFetch.mockImplementation(
            answer((url) => url === '/api/subresource'),
        );
        const onDone = jest.fn();
        const onError = jest.fn();

        const dispatched = await run({
            resource,
            fields: ['id'],
            titleField: null,
            onDone,
            onError,
        });

        expect(calls()).toHaveLength(1);
        expect(onError).toHaveBeenCalledWith(expect.any(Error));
        expect(onDone).not.toHaveBeenCalled();
        expect(dispatched).toEqual([]);
    });

    it('creates no field and no title when none is ticked', async () => {
        mockedFetch.mockImplementation(answer());
        const onDone = jest.fn();

        const dispatched = await run(
            {
                resource,
                fields: [],
                titleField: null,
                onDone,
                onError: jest.fn(),
            },
            {
                publication: { published: true },
                configTenant: { configTenant: { enableAutoPublication: true } },
            },
        );

        expect(calls()).toHaveLength(1);
        expect(onDone).toHaveBeenCalledWith({
            id: 'sr1',
            missingFields: [],
            titleMissing: false,
        });
        expect(dispatched.map(({ type }) => type)).not.toContain(PUBLISH);
    });

    it('publishes once when published with auto-publication', async () => {
        mockedFetch.mockImplementation(answer());

        const dispatched = await run(
            {
                resource,
                fields: ['id', 'name'],
                titleField: null,
                onDone: jest.fn(),
                onError: jest.fn(),
            },
            {
                publication: { published: true },
                configTenant: { configTenant: { enableAutoPublication: true } },
            },
        );

        expect(dispatched.filter(({ type }) => type === PUBLISH)).toHaveLength(
            1,
        );
    });

    it('appends the fields after the existing ones', async () => {
        mockedFetch.mockImplementation(answer());

        await run(
            {
                resource,
                fields: ['id', 'name'],
                titleField: null,
                onDone: jest.fn(),
                onError: jest.fn(),
            },
            {
                fields: {
                    byName: {
                        uri: { name: 'uri', position: 0 },
                        a: { name: 'a', position: 4 },
                    },
                    list: ['uri', 'a'],
                },
            },
        );

        expect(
            calls()
                .filter(({ url }) => url === '/api/field')
                .map(({ body }) => body.position),
        ).toEqual([5, 6]);
    });

    it('lets two creations run to their end', () => {
        expect(watchCreateSubresource().next().value).toEqual(
            // @ts-expect-error TS2769
            takeEvery(CREATE_SUBRESOURCE, handleCreateSubresource),
        );
    });
});

describe('handleDeleteSubresource', () => {
    beforeEach(() => {
        mockedFetch.mockReset();
    });

    const runDelete = async (
        fails: boolean,
        state: Record<string, unknown> = {},
    ) => {
        mockedFetch.mockImplementation(answer(() => fails));
        const onDone = jest.fn();
        const onError = jest.fn();
        const dispatched: { type: string; payload?: unknown }[] = [];
        await runSaga(
            {
                dispatch: (action: { type: string }) => dispatched.push(action),
                getState: () => ({
                    user: { token: 'token' },
                    publication: { published: false },
                    configTenant: { configTenant: {} },
                    ...state,
                }),
            },
            handleDeleteSubresource,
            { payload: { id: 'sr1', onDone, onError } },
        ).toPromise();
        return { dispatched, onDone, onError };
    };

    it('takes it out of the list and reloads its fields, which went with it', async () => {
        const { dispatched, onDone, onError } = await runDelete(false);

        expect(calls()).toEqual([
            expect.objectContaining({
                url: '/api/subresource/sr1',
                method: 'DELETE',
            }),
        ]);
        const types = dispatched.map(({ type }) => type);
        expect(types).toContain(DELETE_SUBRESOURCE_OPTIMISTIC);
        expect(types).toContain(LOAD_FIELD);
        expect(types).not.toContain(PUBLISH);
        expect(onDone).toHaveBeenCalled();
        expect(onError).not.toHaveBeenCalled();
    });

    it('publishes again when published with auto-publication', async () => {
        const { dispatched } = await runDelete(false, {
            publication: { published: true },
            configTenant: { configTenant: { enableAutoPublication: true } },
        });

        expect(dispatched.map(({ type }) => type)).toContain(PUBLISH);
    });

    it('calls onError and leaves the list when the delete fails', async () => {
        const { dispatched, onDone, onError } = await runDelete(true);

        expect(dispatched).toEqual([]);
        expect(onDone).not.toHaveBeenCalled();
        expect(onError).toHaveBeenCalled();
    });

    it('the list loses the deleted one', () => {
        const state = {
            ...initialState,
            subresources: [
                { _id: 'sr1', name: 'A', path: 'a', identifier: null },
                { _id: 'sr2', name: 'B', path: 'b', identifier: null },
            ],
        };

        expect(
            reducer(state, {
                type: DELETE_SUBRESOURCE_OPTIMISTIC,
                payload: 'sr1',
            }).subresources.map(({ _id }) => _id),
        ).toEqual(['sr2']);
    });
});
