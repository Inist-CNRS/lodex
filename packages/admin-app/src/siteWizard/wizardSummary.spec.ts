import { getDataSummary } from './wizardSummary';

const translate = (key: string) =>
    key === 'upload_by_text' ? 'Saisie libre' : key;

describe('getDataSummary', () => {
    it('lists the file names', () => {
        expect(
            getDataSummary(
                { tab: 'file', fileNames: ['a.csv', 'b.csv'], url: '' },
                translate,
            ),
        ).toBe('a.csv, b.csv');
    });

    it('gives the url', () => {
        expect(
            getDataSummary(
                { tab: 'url', fileNames: [], url: 'https://x' },
                translate,
            ),
        ).toBe('https://x');
    });

    it('names the free text input', () => {
        expect(
            getDataSummary({ tab: 'text', fileNames: [], url: '' }, translate),
        ).toBe('Saisie libre');
    });
});
