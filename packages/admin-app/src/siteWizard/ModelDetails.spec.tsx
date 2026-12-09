import { render } from '../test-utils';
import { screen } from '@testing-library/react';
import type { CatalogModel } from '@lodex/common';
import { ModelDetails } from './ModelDetails';

const model: CatalogModel = {
    id: 'a',
    url: 'http://a.tar',
    loader: 'la',
    importTypes: ['url', 'file'],
};

describe('ModelDetails', () => {
    it('should display the title, the description and the expected data', () => {
        render(<ModelDetails model={model} />);
        expect(screen.getByText('mc_a_title')).toBeInTheDocument();
        expect(screen.getByText('mc_a_description')).toHaveStyle(
            'white-space: pre-line',
        );
        expect(
            screen.getByText('site_wizard_import_mode+{"smart_count":2}'),
        ).toBeVisible();
        expect(
            screen.getByText('upload_by_url, upload_by_file'),
        ).toBeInTheDocument();
    });

    it('should display neither screenshot nor links when the model has none', () => {
        render(<ModelDetails model={model} />);
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('should display the screenshot and the links', () => {
        render(
            <ModelDetails
                model={{
                    ...model,
                    id: 'hal2lodex',
                    doc: 'http://a.doc',
                    demo: 'http://a.demo',
                }}
            />,
        );
        expect(
            screen.getByRole('img', { name: 'site_wizard_screenshot_alt' }),
        ).toHaveAttribute('src', 'file-stub');
        for (const [name, href] of [
            ['site_wizard_documentation_link', 'http://a.doc'],
            ['site_wizard_demo_link', 'http://a.demo'],
        ]) {
            const link = screen.getByRole('link', { name });
            expect(link).toHaveAttribute('href', href);
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        }
    });
});
