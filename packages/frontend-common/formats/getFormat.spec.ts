import {
    getFormatInitialArgs,
    getIsValidArgs,
    getViewComponent,
} from './getFormat';

jest.mock('./formats', () => ({
    FORMATS_CATALOG: [
        {
            componentName: 'fake',
            component: {
                Component: (): null => null,
                AdminComponent: (): null => null,
                defaultArgs: { a: 1 },
                initialArgs: { b: true },
                isValidArgs: (args: { ok?: boolean }) => args.ok !== false,
            },
        },
        {
            componentName: 'title',
            component: {
                Component: (): null => null,
                AdminComponent: (): null => null,
                defaultArgs: {},
            },
        },
    ],
}));

describe('getFormatInitialArgs', () => {
    it('adds the initial args to the default args', () => {
        expect(getFormatInitialArgs('fake')).toEqual({ a: 1, b: true });
    });

    it('returns the default args of a format without initial args', () => {
        expect(getFormatInitialArgs('title')).toEqual({});
    });
});

describe('getViewComponent', () => {
    it('does not use the initial args to display a saved format', () => {
        const { args } = getViewComponent(
            { format: { name: 'fake', args: {} } },
            false,
        );
        expect(args).toEqual({ a: 1 });
    });
});

describe('getIsValidArgs', () => {
    it('uses the validation of the format', () => {
        expect(getIsValidArgs('fake', { ok: false })).toBe(false);
        expect(getIsValidArgs('fake', { ok: true })).toBe(true);
    });

    it('accepts any args for a format without validation', () => {
        expect(getIsValidArgs('title', {})).toBe(true);
    });
});
