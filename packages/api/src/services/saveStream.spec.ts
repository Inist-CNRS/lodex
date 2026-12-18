import { Readable } from 'stream';
import saveStream from './saveStream';

describe('saveStream', () => {
    it('fails when the stream of the rows fails', async () => {
        const stream = new Readable({
            objectMode: true,
            read() {
                this.destroy(new Error('CursorNotFound'));
            },
        });
        const ctx = {
            tenant: 'lodex',
            dataset: { count: jest.fn(async () => 0), insertBatch: jest.fn() },
        };
        await expect(saveStream(stream, ctx)).rejects.toThrow('CursorNotFound');
    });
});
