import { fireEvent, waitFor } from '@testing-library/react';
import { toast } from '@lodex/common';

// @ts-expect-error TS7017
global.UPLOAD_LIMIT = 1;

import { render } from '../test-utils';
jest.mock('@lodex/common/src/tools/toast');
import {
    DatasetSourceInput,
    getDatasetSource,
    type DatasetSourceInputProps,
} from './DatasetSourceInput';

describe('getDatasetSource', () => {
    const file = new File(['a'], 'a.csv');
    const base = { tab: 'file' as const, files: [], url: '', text: '' };

    it('should return a file source', () => {
        expect(
            getDatasetSource({
                ...base,
                files: [{ file, data: '' }],
            }),
        ).toEqual({ type: 'file', files: [file] });
    });

    it('should return a url source for http and https urls', () => {
        expect(
            getDatasetSource({ ...base, tab: 'url', url: 'https://x.org/a' }),
        ).toEqual({ type: 'url', url: 'https://x.org/a' });
        expect(
            getDatasetSource({ ...base, tab: 'url', url: 'http://x.org/a' }),
        ).toEqual({ type: 'url', url: 'http://x.org/a' });
    });

    it('should return a text source', () => {
        expect(
            getDatasetSource({ ...base, tab: 'text', text: '[{"a":1}]' }),
        ).toEqual({ type: 'text', text: '[{"a":1}]' });
    });

    it('should return null when the active tab has no valid data', () => {
        expect(getDatasetSource(base)).toBeNull();
        expect(getDatasetSource({ ...base, tab: 'url', url: '' })).toBeNull();
        expect(
            getDatasetSource({ ...base, tab: 'url', url: 'ftp://x' }),
        ).toBeNull();
        expect(getDatasetSource({ ...base, tab: 'text', text: '' })).toBeNull();
        expect(
            getDatasetSource({
                ...base,
                tab: 'url',
                url: '',
                text: 'x',
                files: [{ file, data: '' }],
            }),
        ).toBeNull();
    });
});

describe('<DatasetSourceInput />', () => {
    const props: DatasetSourceInputProps = {
        tab: 'file',
        onTabChange: jest.fn(),
        files: [],
        onFilesChange: jest.fn(),
        url: '',
        onUrlChange: jest.fn(),
        text: '',
        onTextChange: jest.fn(),
    };

    it('should render the three tabs and notify tab changes', () => {
        const onTabChange = jest.fn();
        const { getByText } = render(
            <DatasetSourceInput {...props} onTabChange={onTabChange} />,
        );

        expect(getByText('upload_by_file')).toBeTruthy();
        expect(getByText('upload_by_url')).toBeTruthy();
        expect(getByText('upload_by_text')).toBeTruthy();

        fireEvent.click(getByText('upload_by_url'));
        expect(onTabChange).toHaveBeenCalledWith('url');
    });

    it('should show invalid_url for a non http url', () => {
        const { getByText } = render(
            <DatasetSourceInput {...props} tab="url" url="ftp://x" />,
        );

        expect(getByText('invalid_url')).toBeTruthy();
    });

    it('should render the alert between the tabs and the form', () => {
        const { getByRole, getByText } = render(
            <DatasetSourceInput {...props}>
                <p>the alert</p>
            </DatasetSourceInput>,
        );

        const alert = getByText('the alert');
        expect(
            getByRole('tablist').compareDocumentPosition(alert) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(
            alert.compareDocumentPosition(getByText('upload_drop_file')) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    describe('the size of the added files', () => {
        // a file of UPLOAD_LIMIT GB is not created for real
        const fileOf = (name: string, gigabytes: number) =>
            Object.defineProperty(new File(['a'], name), 'size', {
                value: gigabytes * 1024 * 1024 * 1024,
            });
        const addFiles = (container: HTMLElement, files: File[]) =>
            fireEvent.change(container.querySelector('input[type=file]')!, {
                target: { files },
            });

        beforeEach(() => {
            (toast as unknown as jest.Mock).mockClear();
        });

        it('should refuse the files over UPLOAD_LIMIT in total, before reading them', async () => {
            const onFilesChange = jest.fn();
            const { container } = render(
                <DatasetSourceInput
                    {...props}
                    files={[{ file: fileOf('a.csv', 0.5), data: '' }]}
                    onFilesChange={onFilesChange}
                />,
            );

            addFiles(container, [fileOf('b.csv', 0.3), fileOf('c.csv', 0.3)]);

            await waitFor(() =>
                expect(toast).toHaveBeenCalledWith(
                    'upload_max_size+{"limit":1}',
                    {
                        type: 'error',
                    },
                ),
            );
            expect(onFilesChange).not.toHaveBeenCalled();
        });

        it('should add the files within UPLOAD_LIMIT in total', async () => {
            const onFilesChange = jest.fn();
            const { container } = render(
                <DatasetSourceInput {...props} onFilesChange={onFilesChange} />,
            );

            addFiles(container, [fileOf('b.csv', 0.3), fileOf('c.csv', 0.3)]);

            await waitFor(() => expect(onFilesChange).toHaveBeenCalled());
            expect(toast).not.toHaveBeenCalledWith(
                'upload_max_size+{"limit":1}',
                {
                    type: 'error',
                },
            );
        });
    });

    describe('the accepted files', () => {
        const addFiles = (container: HTMLElement, files: File[]) =>
            fireEvent.change(container.querySelector('input[type=file]')!, {
                target: { files },
            });

        beforeEach(() => {
            (toast as unknown as jest.Mock).mockClear();
        });

        it('should only offer the accepted extensions in the file picker', () => {
            const { container } = render(
                <DatasetSourceInput {...props} acceptedFiles={['.zip']} />,
            );

            expect(container.querySelector('input[type=file]')).toHaveAttribute(
                'accept',
                '.zip',
            );
        });

        it('should refuse the files of another extension, naming the accepted ones', async () => {
            const onFilesChange = jest.fn();
            const { container } = render(
                <DatasetSourceInput
                    {...props}
                    acceptedFiles={['.zip']}
                    onFilesChange={onFilesChange}
                />,
            );

            addFiles(container, [
                new File(['a'], 'a.zip'),
                new File(['{}'], 'b.jsonl'),
            ]);

            await waitFor(() =>
                expect(toast).toHaveBeenCalledWith(
                    'upload_file_not_accepted+{"files":"b.jsonl","formats":".zip"}',
                    { type: 'error' },
                ),
            );
            expect(onFilesChange).not.toHaveBeenCalled();
        });

        it('should add the files of an accepted extension, whatever its case', async () => {
            const onFilesChange = jest.fn();
            const { container } = render(
                <DatasetSourceInput
                    {...props}
                    acceptedFiles={['.zip']}
                    onFilesChange={onFilesChange}
                />,
            );

            addFiles(container, [new File(['a'], 'A.ZIP')]);

            await waitFor(() => expect(onFilesChange).toHaveBeenCalled());
            expect(toast).not.toHaveBeenCalledWith(
                expect.stringContaining('upload_file_not_accepted'),
                expect.anything(),
            );
        });
    });
});
