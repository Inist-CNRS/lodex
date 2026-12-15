import { doPublish } from './publish';
import { queuePublisher } from '../../workers/tools';
import { RESOURCE_TITLE_REQUIRED } from '../../services/resourceTitle';

jest.mock('../../workers/tools', () => ({
    queuePublisher: jest.fn(),
}));

const ctxWith = (title: unknown): any => ({
    tenant: 'lodex_test',
    field: { findResourceTitle: async () => title },
});

describe('publish', () => {
    describe('doPublish', () => {
        afterEach(() => {
            jest.clearAllMocks();
        });

        it('queues a publication when a resource title exists', async () => {
            const ctx = ctxWith({ name: 'title', overview: 1 });

            await doPublish(ctx);

            expect(queuePublisher).toHaveBeenCalledWith(
                'lodex_test',
                expect.any(String),
            );
            expect(ctx.status).toBe(200);
            expect(ctx.body).toEqual({ status: 'publishing' });
        });

        it('refuses without a resource title and does not queue', async () => {
            const ctx = ctxWith(null);

            await doPublish(ctx);

            expect(ctx.status).toBe(400);
            expect(ctx.body).toEqual({ error: RESOURCE_TITLE_REQUIRED });
            expect(queuePublisher).not.toHaveBeenCalled();
        });
    });
});
