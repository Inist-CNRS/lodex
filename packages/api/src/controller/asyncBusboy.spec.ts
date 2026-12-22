import asyncBusboy from '@recuperateur/async-busboy';
import { Readable } from 'stream';

const BOUNDARY = 'lodex';

const part = (name: string, filename?: string) =>
    `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"${
        filename ? `; filename="${filename}"` : ''
    }\r\n\r\nvalue\r\n`;

const multipartRequest = (parts: string[]) => {
    const request: any = Readable.from([
        Buffer.from(`${parts.join('')}--${BOUNDARY}--\r\n`),
    ]);
    request.headers = {
        'content-type': `multipart/form-data; boundary=${BOUNDARY}`,
    };
    return request;
};

const fields = (count: number) =>
    Array.from({ length: count }, (_, i) => part(`field${i}`));

const files = (count: number) =>
    Array.from({ length: count }, (_, i) => part(`file${i}`, `${i}.txt`));

describe('multipart parsing of the API', () => {
    it('should parse a resumable upload chunk', async () => {
        const result = await asyncBusboy(
            multipartRequest([...fields(20), ...files(1)]),
        );

        expect(Object.keys(result.fields)).toHaveLength(20);
        expect(result.files).toHaveLength(1);
    });

    it('should refuse a request with too many fields', async () => {
        await expect(
            asyncBusboy(multipartRequest(fields(101))),
        ).rejects.toMatchObject({ status: 413 });
    });

    it('should refuse a request with too many files', async () => {
        await expect(
            asyncBusboy(multipartRequest(files(11))),
        ).rejects.toMatchObject({ status: 413 });
    });
});
