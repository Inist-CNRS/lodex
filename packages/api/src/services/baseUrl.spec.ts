import config from 'config';
import { getBaseUrl } from './baseUrl';

describe('getBaseUrl', () => {
    const mockConfig = (values: Record<string, unknown>) => {
        jest.spyOn(config, 'has').mockImplementation(
            (key: string) => values[key] !== undefined,
        );
        jest.spyOn(config, 'get').mockImplementation(
            ((key: string) => values[key]) as any,
        );
    };

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each([
        ['https://lodex.example.org', 'https://lodex.example.org'],
        ['https://lodex.example.org/', 'https://lodex.example.org'],
        [' https://lodex.example.org// ', 'https://lodex.example.org'],
        ['https://lodex.example.org/lodex', 'https://lodex.example.org/lodex'],
    ])('should return the configured URL %j', (baseURL, expected) => {
        mockConfig({ baseURL, port: 3000 });

        expect(getBaseUrl()).toBe(expected);
    });

    it.each([undefined, '', '  '])(
        'should fall back to the local address when baseURL is %j',
        (baseURL) => {
            mockConfig({ baseURL, port: 4000 });

            expect(getBaseUrl()).toBe('http://localhost:4000');
        },
    );
});
