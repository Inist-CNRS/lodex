import { duplicateField } from './field';
import { getOrCreateWorkerQueue } from '../../workers';

const mockAdd = jest.fn();
jest.mock('../../workers', () => ({
    getOrCreateWorkerQueue: jest.fn(() => ({ add: mockAdd })),
}));
jest.mock('../../services/indexSearchableFields', () => jest.fn());
jest.mock('../../services/generateUid', () => async () => 'newName');

const ctxWith = (title: unknown): any => {
    const field = { _id: 'id', name: 'abcd', label: 'Titre', position: 1 };
    return {
        tenant: 'lodex_test',
        request: { body: { fieldId: 'id' } },
        field: {
            findOneById: jest.fn(async () => ({ ...field })),
            create: jest.fn(async (created) => ({ ...created, _id: 'new' })),
            updateOneById: jest.fn(async (_id, updated) => updated),
            findResourceTitle: jest.fn(async () => title),
        },
    };
};

describe('duplicateField', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('duplicates the field and publishes with a resource title', async () => {
        const ctx = ctxWith({ name: 'title', overview: 1 });

        await duplicateField(ctx);

        expect(ctx.status).toBe(200);
        expect(ctx.body).toEqual(
            expect.objectContaining({ label: 'Titre_copy', name: 'newName' }),
        );
        expect(getOrCreateWorkerQueue).toHaveBeenCalledWith('lodex_test', 1);
        expect(mockAdd).toHaveBeenCalled();
    });

    it('duplicates the field without publishing without a resource title', async () => {
        const ctx = ctxWith(null);

        await duplicateField(ctx);

        expect(ctx.status).toBe(200);
        expect(ctx.body).toEqual(
            expect.objectContaining({ label: 'Titre_copy' }),
        );
        expect(mockAdd).not.toHaveBeenCalled();
    });
});
