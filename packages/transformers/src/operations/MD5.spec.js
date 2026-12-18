import MD5 from './MD5';

describe('MD5', () => {
    it('should return the md5 hash of the value', async () => {
        expect(await MD5()('abc')).toBe('900150983cd24fb0d6963f7d28e17f72');
    });

    it('should hash each value of an array', async () => {
        expect(await MD5()(['abc', 'abc'])).toEqual([
            '900150983cd24fb0d6963f7d28e17f72',
            '900150983cd24fb0d6963f7d28e17f72',
        ]);
    });

    it('should leave an empty value as is', async () => {
        expect(await MD5()(null)).toBeNull();
        expect(await MD5()(undefined)).toBeUndefined();
    });
});
