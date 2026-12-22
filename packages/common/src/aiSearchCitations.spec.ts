import {
    AI_SEARCH_CITATION_SOURCE,
    splitCitationUris,
} from './aiSearchCitations';

describe('AI_SEARCH_CITATION_SOURCE', () => {
    const markers = (text: string) =>
        [...text.matchAll(new RegExp(AI_SEARCH_CITATION_SOURCE, 'g'))].map(
            (match) => [match[0], match[1]],
        );

    it('matches a marker of one uri or of several, separated by a comma or a semicolon', () => {
        expect(
            markers('x [uid:/a] y [uid:/a, uid:/b] z [uid:/a;uid:/b]'),
        ).toEqual([
            ['[uid:/a]', 'uid:/a'],
            ['[uid:/a, uid:/b]', 'uid:/a, uid:/b'],
            ['[uid:/a;uid:/b]', 'uid:/a;uid:/b'],
        ]);
    });

    it('does not match bracketed text that cites no uri', () => {
        expect(markers('[voir ci-dessous] [1]')).toEqual([]);
    });
});

describe('splitCitationUris', () => {
    it('splits the uris of a marker', () => {
        expect(splitCitationUris('uid:/a, uid:/b ;uid:/c')).toEqual([
            'uid:/a',
            'uid:/b',
            'uid:/c',
        ]);
    });
});
