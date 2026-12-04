import { getSectionSummaries, type FieldValues } from './index';

// it loads the whole admin
jest.mock('../../api/field', () => ({ duplicateField: jest.fn() }));

const translate = (key: string) => key;
const field = (values: Partial<FieldValues>) =>
    ({ _id: '1', name: 'abcd', ...values }) as FieldValues;

describe('getSectionSummaries', () => {
    it('should name the value source and its columns', () => {
        const summaries = getSectionSummaries(
            field({
                transformers: [
                    {
                        id: '1',
                        operation: 'CONCAT',
                        args: [
                            { name: 'column', type: 'column', value: 'title' },
                            { name: 'column', type: 'column', value: 'year' },
                        ],
                    },
                ],
            }),
            translate,
        );
        expect(summaries.general).toEqual(['from_columns', 'title, year']);
    });

    it('should say when there is no value source', () => {
        expect(getSectionSummaries(field({}), translate).general).toEqual([
            'no_value_source',
            '',
        ]);
    });

    it('should sum up the display: hidden, format and width', () => {
        expect(
            getSectionSummaries(
                field({
                    display: false,
                    format: { name: 'paragraph' },
                    width: 50,
                }),
                translate,
            ).display,
        ).toEqual(['hidden', 'formatParagraph', '50 %']);
        expect(getSectionSummaries(field({}), translate).display).toEqual([
            '',
            'no_format',
            '',
        ]);
    });

    it('should tell whether the field can be annotated, by default yes', () => {
        expect(getSectionSummaries(field({}), translate).annotations).toEqual([
            'annotations_enabled',
        ]);
        expect(
            getSectionSummaries(field({ annotable: false }), translate)
                .annotations,
        ).toEqual(['annotations_disabled']);
    });

    it('should show the end of the scheme URI', () => {
        expect(
            getSectionSummaries(
                field({ scheme: 'http://purl.org/dc/terms/title' }),
                translate,
            ).semantics,
        ).toEqual(['title']);
        expect(getSectionSummaries(field({}), translate).semantics).toEqual([
            'no_scheme',
        ]);
    });
});
