import { SCOPE_DOCUMENT } from '@lodex/common';

import {
    selectHasResourceTitle,
    selectIsResourceTitleMissing,
} from './resourceTitle';

const stateWith = (fields: { name: string; overview?: number }[]) => ({
    fields: {
        byName: Object.fromEntries(
            fields.map((field) => [
                field.name,
                { ...field, scope: SCOPE_DOCUMENT },
            ]),
        ),
        list: fields.map(({ name }) => name),
    },
});

describe('selectHasResourceTitle', () => {
    it('is true with a resource title field', () => {
        expect(
            selectHasResourceTitle(
                stateWith([{ name: 'uri' }, { name: 'label', overview: 1 }]),
            ),
        ).toBe(true);
    });

    it('is false when only other syndication levels are set', () => {
        expect(
            selectHasResourceTitle(
                stateWith([{ name: 'uri' }, { name: 'label', overview: 2 }]),
            ),
        ).toBe(false);
    });
});

describe('selectIsResourceTitleMissing', () => {
    it('is true with data and no resource title', () => {
        expect(
            selectIsResourceTitleMissing(
                stateWith([{ name: 'uri' }, { name: 'label' }]),
            ),
        ).toBe(true);
    });

    // nothing to publish yet: the title is not what blocks the publication
    it('is false without data', () => {
        expect(selectIsResourceTitleMissing(stateWith([{ name: 'uri' }]))).toBe(
            false,
        );
    });

    it('is false with a resource title', () => {
        expect(
            selectIsResourceTitleMissing(
                stateWith([{ name: 'uri' }, { name: 'label', overview: 1 }]),
            ),
        ).toBe(false);
    });
});
