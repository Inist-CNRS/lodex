import from from 'from';
import ezs from '@ezs/core';
import statements from '.';

ezs.use(statements);

describe('$MD5', () => {
    test('with valid parameter', (done) => {
        const script = `
            [$MD5]
            field = b

            [exchange]
            value = omit('$origin')
        `;
        const input = [{ a: 1, b: 'abc' }, { a: 2 }];
        const output = [];
        from(input)
            .pipe(ezs('delegate', { script }))
            .pipe(ezs.catch())
            .on('error', done)
            .on('data', (chunk) => output.push(chunk))
            .on('end', () => {
                expect(output).toHaveLength(2);
                expect(output[0].b).toEqual('900150983cd24fb0d6963f7d28e17f72');
                expect(output[1].b).toBeNull();
                done();
            });
    });
});
