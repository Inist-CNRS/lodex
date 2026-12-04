// its import of the admin entry point needs Vite
jest.mock('../api/field', () => ({}));

import { getRowHeight, moveItem } from './FieldGrid';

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

describe('moveItem', () => {
    const items = [
        { id: 'b', width: 5, position: 4 },
        { id: 'a', width: 10, position: 2 },
        { id: 'c', width: 5, position: 7 },
    ];

    it('moves a field up, before the one shown above it', () => {
        expect(moveItem(items, 'b', -1)).toEqual([
            { id: 'b', width: 5, position: 1 },
            { id: 'a', width: 10, position: 2 },
            { id: 'c', width: 5, position: 3 },
        ]);
    });

    it('moves a field down, after the one shown below it', () => {
        expect(moveItem(items, 'b', 1)).toEqual([
            { id: 'a', width: 10, position: 1 },
            { id: 'c', width: 5, position: 2 },
            { id: 'b', width: 5, position: 3 },
        ]);
    });

    it('leaves the order as it is past the first or the last field', () => {
        expect(moveItem(items, 'a', -1)).toBe(items);
        expect(moveItem(items, 'c', 1)).toBe(items);
    });
});
