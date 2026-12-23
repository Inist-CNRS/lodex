import { ObjectId } from 'mongodb';
import { patchFieldVisibility } from './field.visibility';

describe('patchFieldVisibility', () => {
    const fieldIds = [
        new ObjectId().toHexString(),
        new ObjectId().toHexString(),
    ];

    it.each([true, false])(
        'sets display to %s for the selected fields only',
        async (display) => {
            const ctx = {
                request: { body: { fieldIds, display } },
                field: { updateMany: jest.fn().mockResolvedValue({}) },
                body: undefined,
            };

            await patchFieldVisibility(ctx);

            expect(ctx.field.updateMany).toHaveBeenCalledTimes(1);
            expect(ctx.field.updateMany).toHaveBeenCalledWith(
                { _id: { $in: fieldIds.map((id) => new ObjectId(id)) } },
                { $set: { display } },
            );
            expect(ctx.body).toEqual({ ok: true });
        },
    );

    it.each([
        { fieldIds: [], display: true },
        { fieldIds: ['invalid'], display: false },
        { fieldIds, display: 'false' },
        { fieldIds: 'all', display: true },
        { fieldIds },
        undefined,
    ])(
        'rejects invalid requests without modifying fields: %j',
        async (body) => {
            const ctx = {
                request: { body },
                field: { updateMany: jest.fn() },
                status: undefined,
            };

            await patchFieldVisibility(ctx);

            expect(ctx.status).toBe(400);
            expect(ctx.field.updateMany).not.toHaveBeenCalled();
        },
    );

    it('does not report success when the database update fails', async () => {
        const ctx = {
            request: { body: { fieldIds, display: false } },
            field: {
                updateMany: jest
                    .fn()
                    .mockRejectedValue(new Error('database error')),
            },
            body: undefined,
        };

        await expect(patchFieldVisibility(ctx)).rejects.toThrow(
            'database error',
        );
        expect(ctx.body).toBeUndefined();
    });
});
