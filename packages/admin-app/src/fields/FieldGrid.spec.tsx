// its import of the admin entry point needs Vite
jest.mock('../api/field', () => ({}));

// @ts-expect-error TS7016: untyped build of react-grid-layout, to drive its real moves
import { compact, moveElement } from 'react-grid-layout/build/utils';
import {
    getRowHeight,
    itemsAfterDrop,
    layoutFromItems,
    moveItem,
} from './FieldGrid';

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

type Item = { id: string; width: number; position: number };

// What the grid shows: the items laid out, then packed as react-grid-layout does
const shownLayout = (items: Item[]) =>
    compact(layoutFromItems(items), 'vertical', 10);

const order = (items: Item[]) =>
    [...items].sort((a, b) => a.position - b.position).map(({ id }) => id);

// Rows of 10 columns:  a(3) b(3) .  .  .  .   /   c(3) d(3)
const items: Item[] = [
    { id: 'a', width: 3, position: 1 },
    { id: 'b', width: 3, position: 2 },
    { id: 'c', width: 5, position: 3 },
    { id: 'd', width: 3, position: 4 },
];

// a drag of the grid: the start layout, and the layout and item it ends on
const drag = (id: string, x: number, y: number) => {
    const start = shownLayout(items);
    const layout = start.map((item: object) => ({ ...item }));
    const dragged = layout.find((item: { i: string }) => item.i === id);
    // moves the dragged item there, and the ones it falls on out of its way
    moveElement(layout, dragged, x, y, true, false, 'vertical', 10, false);
    return { start, dragged };
};

describe('itemsAfterDrop', () => {
    it('puts a field dropped at the right end of a row after the last field of that row', () => {
        // d, from the second row, dropped over the right half of b
        const { start, dragged } = drag('d', 5, 0);

        expect(order(itemsAfterDrop(items, start, dragged))).toEqual([
            'a',
            'b',
            'd',
            'c',
        ]);
    });

    it('puts a field dropped over the left half of another before it', () => {
        const { start, dragged } = drag('d', 3, 0);

        expect(order(itemsAfterDrop(items, start, dragged))).toEqual([
            'a',
            'd',
            'b',
            'c',
        ]);
    });

    it('keeps the other fields in their order when one is moved down', () => {
        // a, dropped at the end of the second row
        const { start, dragged } = drag('a', 7, 1);

        expect(order(itemsAfterDrop(items, start, dragged))).toEqual([
            'b',
            'c',
            'd',
            'a',
        ]);
    });
});
