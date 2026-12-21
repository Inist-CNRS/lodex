import merge from '../../../utils/merge';
import accordion from '../resources-accordion';
import grid from '../resources-grid';

// What FormatEditionDialog does: a new format gets defaultArgs + initialArgs,
// a saved one reopens with those under its own args. getViewComponent only
// merges defaultArgs.
describe.each([
    ['grid', grid],
    ['accordion', accordion],
])('minimum similarity of the resources %s', (_name, format) => {
    const initialArgs = merge(format.defaultArgs, format.initialArgs);

    it('starts a new format at 0.6', () => {
        expect(initialArgs.params.minSimilarity).toBe(0.6);
    });

    it('does not add a minimum when displaying a saved format', () => {
        expect(format.defaultArgs.params).not.toHaveProperty('minSimilarity');
    });

    it('keeps a cleared minimum cleared when the format is reopened', () => {
        const saved = { params: { minSimilarity: null } };
        expect(merge(initialArgs, saved).params.minSimilarity).toBeNull();
    });
});
