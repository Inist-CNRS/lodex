import {
    getDisplayedInfo,
    hasDisplayedField,
    isValidDisplayedInfoArgs,
    toDisplayedFieldParams,
} from './displayedInfo';

const fullEntry = {
    id: 'uid:/a',
    url: 'http://host/uid:/a',
    title: 'Title',
    summary: 'Summary',
    subtitle: 'Subtitle',
    detail1: 'Detail 1',
    detail2: 'Detail 2',
    similarity: 0.8,
};

describe('toDisplayedFieldParams', () => {
    it('sends every chosen field, and an empty name for the others, when the toggle is off', () => {
        const args = toDisplayedFieldParams({
            useSearchSyndication: false,
            displayedFields: { title: 'a' },
            params: { maxSize: 5 },
        });
        expect(args.params).toEqual({
            maxSize: 5,
            titleField: 'a',
            subtitleField: '',
            summaryField: '',
            detail1Field: '',
            detail2Field: '',
        });
    });

    it('sends no field but keeps the chosen ones when the toggle is on', () => {
        const args = toDisplayedFieldParams({
            useSearchSyndication: true,
            displayedFields: { title: 'a' },
            params: { maxSize: 5, titleField: 'a', summaryField: '' },
        });
        expect(args.params).toEqual({ maxSize: 5 });
        expect(args.displayedFields).toEqual({ title: 'a' });
    });

    it('sends no field for a format saved before the setting', () => {
        const args = toDisplayedFieldParams({ params: { maxSize: 5 } });
        expect(args.params).toEqual({ maxSize: 5 });
    });
});

describe('hasDisplayedField', () => {
    it('is false when no field is chosen', () => {
        expect(hasDisplayedField({})).toBe(false);
        expect(hasDisplayedField({ displayedFields: { title: '' } })).toBe(
            false,
        );
    });

    it('is true when one field is chosen', () => {
        expect(hasDisplayedField({ displayedFields: { detail2: 'x' } })).toBe(
            true,
        );
    });
});

describe('isValidDisplayedInfoArgs', () => {
    it('refuses the toggle off without any field', () => {
        expect(
            isValidDisplayedInfoArgs({
                useSearchSyndication: false,
                displayedFields: { title: '' },
            }),
        ).toBe(false);
    });

    it('accepts the toggle off with one field', () => {
        expect(
            isValidDisplayedInfoArgs({
                useSearchSyndication: false,
                displayedFields: { detail2: 'x' },
            }),
        ).toBe(true);
    });

    it('accepts the toggle on, or a format saved before the setting', () => {
        expect(isValidDisplayedInfoArgs({ useSearchSyndication: true })).toBe(
            true,
        );
        expect(isValidDisplayedInfoArgs({})).toBe(true);
    });
});

describe('getDisplayedInfo', () => {
    it('keeps title and description only for a format saved before the setting', () => {
        expect(
            getDisplayedInfo(fullEntry, {
                useSearchSyndication: undefined,
                isKnownSource: true,
            }),
        ).toEqual({ title: 'Title', summary: 'Summary' });
    });

    it('keeps title and description only for a custom routine', () => {
        expect(
            getDisplayedInfo(fullEntry, {
                useSearchSyndication: true,
                isKnownSource: false,
            }),
        ).toEqual({ title: 'Title', summary: 'Summary' });
    });

    it('gives the five values for a Lodex routine with the setting', () => {
        expect(
            getDisplayedInfo(fullEntry, {
                useSearchSyndication: true,
                isKnownSource: true,
            }),
        ).toEqual({
            title: 'Title',
            summary: 'Summary',
            subtitle: 'Subtitle',
            detail1: 'Detail 1',
            detail2: 'Detail 2',
        });
    });

    it('joins the values of a list field', () => {
        expect(
            getDisplayedInfo(
                {
                    title: ['First title'],
                    detail1: ['Kévin Cousot', 'Cédric Lopez'],
                } as never,
                { useSearchSyndication: true, isKnownSource: true },
            ),
        ).toEqual({
            title: 'First title',
            detail1: 'Kévin Cousot, Cédric Lopez',
        });
    });

    it('shows a number but leaves out a value that is not text', () => {
        expect(
            getDisplayedInfo(
                {
                    title: 'Title',
                    subtitle: 2023,
                    detail2: { lang: 'fr', value: 'objet' },
                } as never,
                { useSearchSyndication: true, isKnownSource: true },
            ),
        ).toEqual({ title: 'Title', subtitle: '2023' });
    });
});
