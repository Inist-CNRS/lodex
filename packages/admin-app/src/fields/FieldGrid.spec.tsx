// its import of the admin entry point needs Vite
jest.mock('../api/field', () => ({}));

import { getRowHeight } from './FieldGrid';

describe('getRowHeight', () => {
    it('keeps the rows on one line when every card is wide enough', () => {
        expect(getRowHeight(1200, [10, 5, 5])).toBe(46);
    });

    it('uses two lines as soon as one card is too narrow', () => {
        expect(getRowHeight(1200, [10, 3])).toBe(72);
    });

    it('uses two lines before the grid is measured', () => {
        expect(getRowHeight(0, [10])).toBe(72);
    });
});
