import { getInstanceName } from './instanceName';

const withDatasetTitle = (title?: string) => ({
    fields: {
        byName: {
            tTl: { name: 'tTl', scope: 'dataset', overview: 100, position: 0 },
        },
        list: ['tTl'],
    },
    characteristic: {
        characteristics: [title === undefined ? {} : { tTl: title }],
    },
});

describe('getInstanceName', () => {
    afterEach(() => {
        // @ts-expect-error TS2339
        delete window.__TENANT__;
        // @ts-expect-error TS2339
        delete window.__SITE_TITLE__;
    });

    it('prefers the site title set in the theme', () => {
        // @ts-expect-error TS2339
        window.__SITE_TITLE__ = 'Portail des thèses';
        expect(getInstanceName(withDatasetTitle('Thèses.fr'))).toBe(
            'Portail des thèses',
        );
    });

    it('falls back to the dataset title without a site title', () => {
        expect(getInstanceName(withDatasetTitle('Thèses.fr'))).toBe(
            'Thèses.fr',
        );
    });

    it('falls back to the tenant when the dataset has no title', () => {
        // @ts-expect-error TS2339
        window.__TENANT__ = 'theses';
        expect(getInstanceName(withDatasetTitle())).toBe('theses');
    });

    it('falls back to the default tenant without a tenant either', () => {
        expect(getInstanceName(withDatasetTitle('  '))).toBe('default');
    });
});
