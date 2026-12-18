import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TestI18N } from '../../../i18n/I18NContext';
import {
    getResourcesExportTooltipKey,
    ResourcesExportMenu,
} from './ResourcesExportMenu';

const mockExportList = jest.fn();
let mockIsExporting = false;
let mockState: Record<string, unknown> = {};

jest.mock('./useExportResourcesList', () => ({
    useExportResourcesList: () => ({
        exportList: mockExportList,
        isExporting: mockIsExporting,
    }),
}));
jest.mock('react-redux', () => ({
    ...jest.requireActual('react-redux'),
    useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));
jest.mock('../../../../public-app/src/graph/GraphAction', () => ({
    GraphAction: ({ children }: { children: React.ReactNode }) => (
        <>{children}</>
    ),
}));

const field = { name: 'similar', scope: 'collection' };
const resource = { uri: 'uid:/me', similar: '/api/run/similar' };

const setup = (props: Record<string, unknown> = {}) =>
    render(
        <TestI18N>
            <ResourcesExportMenu
                field={field}
                resource={resource}
                data={[{ id: 'uid:/1' }]}
                total={1}
                allowToLoadMore={false}
                {...props}
            />
        </TestI18N>,
    );

describe('ResourcesExportMenu', () => {
    beforeEach(() => {
        mockExportList.mockReset().mockResolvedValue(undefined);
        mockIsExporting = false;
        mockState = {
            export: {
                exporters: [
                    { exportID: 'csv', label: 'CSV', type: 'file' },
                    { exportID: 'jsonl', label: 'JSONL', type: 'file' },
                    { exportID: 'sitemap', label: 'Sitemap', type: 'url' },
                ],
            },
        };
    });

    it('lists the loaded exporters with their translated labels', async () => {
        setup();
        await userEvent.click(
            screen.getByRole('button', {
                name: 'resources_export_button_tooltip',
            }),
        );

        expect(screen.getByText('CSV')).toBeInTheDocument();
        expect(screen.getByText('JSONL')).toBeInTheDocument();
        expect(screen.queryByText('Sitemap')).not.toBeInTheDocument();
    });

    it('calls exportList with the exporter id on click', async () => {
        setup();
        await userEvent.click(
            screen.getByRole('button', {
                name: 'resources_export_button_tooltip',
            }),
        );
        await userEvent.click(screen.getByText('JSONL'));

        expect(mockExportList).toHaveBeenCalledWith('jsonl');
    });

    it('shows the resources tooltip of a format on hover', async () => {
        setup();
        await userEvent.click(
            screen.getByRole('button', {
                name: 'resources_export_button_tooltip',
            }),
        );
        await userEvent.hover(screen.getByText('CSV'));

        expect(
            await screen.findByText('resources_export_visible_fields_tooltip'),
        ).toBeInTheDocument();
    });

    it('renders nothing without items', () => {
        const { container } = setup({ data: [] });
        expect(container).toBeEmptyDOMElement();
    });

    it('renders nothing without exporters', () => {
        mockState = { export: { exporters: [] } };
        const { container } = setup();
        expect(container).toBeEmptyDOMElement();
    });

    it('renders nothing in the admin preview (no export state)', () => {
        mockState = {};
        const { container } = setup();
        expect(container).toBeEmptyDOMElement();
    });

    it('renders nothing for a source on another host', () => {
        const { container } = setup({
            resource: { similar: 'http://elsewhere.test/api/run/similar' },
        });
        expect(container).toBeEmptyDOMElement();
    });
});

describe('getResourcesExportTooltipKey', () => {
    it.each([
        ['csv', 'resources_export_visible_fields_tooltip'],
        ['TSV', 'resources_export_visible_fields_tooltip'],
        ['tsv-full', 'resources_export_all_fields_tooltip'],
        ['json', 'resources_export_json_tooltip'],
        ['ris', 'ris-tooltip'],
    ])('%s → %s', (exportID, key) => {
        expect(getResourcesExportTooltipKey(exportID)).toBe(key);
    });
});
