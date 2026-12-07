import { render } from '../test-utils';
import { screen } from '@testing-library/react';
import type { CatalogModel } from '@lodex/common';
import { DataHelp, DataStep } from './DataStep';

const model: CatalogModel = {
    id: 'a',
    url: 'http://a.tar',
    loader: 'la',
    importTypes: ['url', 'file'],
};

const globals = globalThis as unknown as Record<string, unknown>;

describe('DataStep', () => {
    it('should display the intro and no help of the model', () => {
        render(
            <DataStep
                tab="url"
                onTabChange={jest.fn()}
                files={[]}
                onFilesChange={jest.fn()}
                url=""
                onUrlChange={jest.fn()}
                text=""
                onTextChange={jest.fn()}
            />,
        );
        expect(screen.getByText('site_wizard_data_intro')).toBeVisible();
        expect(screen.queryByText(/mc_a_import_help/)).not.toBeInTheDocument();
        expect(
            screen.queryByText(/site_wizard_expected_data_by/),
        ).not.toBeInTheDocument();
    });
});

describe('DataHelp', () => {
    afterEach(() => {
        delete globals.__FR__;
        delete globals.__EN__;
    });

    it('should display the expected data, the import help and the links', () => {
        globals.__FR__ = { mc_a_import_help: 'x' };
        globals.__EN__ = { mc_a_import_help: 'x' };
        render(
            <DataHelp
                model={{ ...model, doc: 'http://a.doc', demo: 'http://a.demo' }}
            />,
        );
        expect(
            screen.getByText(
                'site_wizard_expected_data_by+{"name":"mc_a_title"}',
            ),
        ).toBeVisible();
        expect(screen.getByText('mc_a_import_help')).toBeVisible();
        expect(
            screen.getByRole('link', {
                name: 'site_wizard_documentation_link',
            }),
        ).toHaveAttribute('href', 'http://a.doc');
        expect(
            screen.getByRole('link', { name: 'site_wizard_demo_link' }),
        ).toHaveAttribute('href', 'http://a.demo');
    });

    it('should display neither help nor links when the model has none', () => {
        render(<DataHelp model={model} />);
        expect(screen.queryByText('mc_a_import_help')).not.toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });
});
