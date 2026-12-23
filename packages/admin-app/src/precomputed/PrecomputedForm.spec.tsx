import '@testing-library/jest-dom';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '../test-utils';

import { createPrecomputed } from '../api/precomputed';
import { PrecomputedForm, type PrecomputedFormProps } from './PrecomputedForm';

jest.mock('../api/precomputed', () => ({
    createPrecomputed: jest.fn(),
    deletePrecomputed: jest.fn(),
    updatePrecomputed: jest.fn(),
    getPreviewPrecomputed: jest.fn().mockResolvedValue({ response: [] }),
}));

jest.mock('../api/job', () => ({
    cancelJob: jest.fn(),
    clearJobs: jest.fn(),
    getJobLogs: jest.fn().mockResolvedValue({ response: { logs: [] } }),
}));

const defaultProps: PrecomputedFormProps = {
    datasetFields: ['field1', 'field2'],
    formValues: {
        name: '',
        webServiceUrl: '',
        sourceColumns: [],
        subPath: '',
    },
    history: { push: jest.fn() },
    onLaunchPrecomputed: jest.fn(),
    onLoadPrecomputedData: jest.fn(),
    isPrecomputedRunning: false,
    handleSubmit: jest.fn(),
    submitting: false,
    match: { params: {} },
};

describe('<PrecomputedForm />', () => {
    it('renders the name field', () => {
        render(<PrecomputedForm {...defaultProps} />);
        expect(screen.getByLabelText('fieldName *')).toBeInTheDocument();
    });

    it('renders the webServiceUrl field', () => {
        render(<PrecomputedForm {...defaultProps} />);
        expect(screen.getByLabelText('webServiceUrl *')).toBeInTheDocument();
    });

    it('renders the sourceColumns field', () => {
        render(<PrecomputedForm {...defaultProps} />);
        expect(screen.getByLabelText('sourceColumns *')).toBeInTheDocument();
    });

    it('renders the logs dialog button in edit mode', () => {
        render(
            <PrecomputedForm
                {...defaultProps}
                initialValues={{
                    _id: '123',
                    status: 'IN_PROGRESS',
                    data: {},
                    name: 'test',
                    jobId: 'job_123',
                    webServiceUrl: 'http://example.com',
                    sourceColumns: ['field1'],
                    subPath: '',
                    startedAt: '2025-01-01',
                }}
            />,
        );
        expect(screen.getByText(/see_logs/i)).toBeInTheDocument();
    });

    describe('RunButton', () => {
        it('renders the RunButton in edit mode', () => {
            render(
                <PrecomputedForm
                    {...defaultProps}
                    initialValues={{
                        _id: '123',
                        status: 'FINISHED',
                        data: {},
                        name: 'test',
                        jobId: 'job_123',
                        webServiceUrl: 'http://example.com',
                        sourceColumns: ['field1'],
                        subPath: '',
                        startedAt: '2025-01-01',
                    }}
                />,
            );
            expect(
                screen.getByRole('button', { name: 'run' }),
            ).toBeInTheDocument();
        });

        it('opens a confirmation modal when RunButton is clicked', async () => {
            const user = userEvent.setup();
            render(
                <PrecomputedForm
                    {...defaultProps}
                    initialValues={{
                        _id: '123',
                        status: 'FINISHED',
                        data: {},
                        name: 'test',
                        jobId: 'job_123',
                        webServiceUrl: 'http://example.com',
                        sourceColumns: ['field1'],
                        subPath: '',
                        startedAt: '2025-01-01',
                    }}
                />,
            );

            await act(() => {
                return user.click(screen.getByRole('button', { name: /run/i }));
            });

            await waitFor(() => {
                expect(
                    screen.getByRole('dialog', {
                        name: 'precomputed_confirm_run',
                    }),
                ).toBeVisible();
            });
        });

        it('closes the modal when cancel button is clicked', async () => {
            const user = userEvent.setup();
            render(
                <PrecomputedForm
                    {...defaultProps}
                    initialValues={{
                        _id: '123',
                        status: 'FINISHED',
                        data: {},
                        name: 'test',
                        jobId: 'job_123',
                        webServiceUrl: 'http://example.com',
                        sourceColumns: ['field1'],
                        subPath: '',
                        startedAt: '2025-01-01',
                    }}
                />,
            );

            await act(() => {
                return user.click(screen.getByRole('button', { name: /run/i }));
            });

            await waitFor(() => {
                expect(
                    screen.getByRole('dialog', {
                        name: 'precomputed_confirm_run',
                    }),
                ).toBeVisible();
            });

            await act(() => {
                return user.click(
                    screen.getByRole('button', {
                        name: 'cancel',
                    }),
                );
            });

            await waitFor(() => {
                expect(
                    screen.queryByRole('dialog', {
                        name: 'precomputed_confirm_run',
                    }),
                ).not.toBeInTheDocument();
            });
        });

        it('calls onLaunchPrecomputed when confirm button is clicked', async () => {
            const user = userEvent.setup();
            const onLaunchPrecomputedMock = jest.fn();
            render(
                <PrecomputedForm
                    {...defaultProps}
                    onLaunchPrecomputed={onLaunchPrecomputedMock}
                    initialValues={{
                        _id: '123',
                        status: 'FINISHED',
                        data: {},
                        name: 'test',
                        jobId: 'job_123',
                        webServiceUrl: 'http://example.com',
                        sourceColumns: ['field1'],
                        subPath: '',
                        startedAt: '2025-01-01',
                    }}
                />,
            );

            await act(() =>
                user.click(
                    screen.getByRole('button', {
                        name: 'run',
                    }),
                ),
            );

            await waitFor(() => {
                expect(
                    screen.getByRole('dialog', {
                        name: 'precomputed_confirm_run',
                    }),
                ).toBeVisible();
            });

            await act(() =>
                user.click(
                    screen.getByRole('button', {
                        name: 'confirm',
                    }),
                ),
            );

            await waitFor(() => {
                expect(onLaunchPrecomputedMock).toHaveBeenCalledWith({
                    id: '123',
                    action: 'relaunch',
                });
            });
        });

        it('disables RunButton when status is IN_PROGRESS', () => {
            render(
                <PrecomputedForm
                    {...defaultProps}
                    initialValues={{
                        _id: '123',
                        status: 'IN_PROGRESS',
                        data: {},
                        name: 'test',
                        jobId: 'job_123',
                        webServiceUrl: 'http://example.com',
                        sourceColumns: ['field1'],
                        subPath: '',
                        startedAt: '2025-01-01',
                    }}
                />,
            );

            const runButton = screen.getByRole('button', { name: 'run' });
            expect(runButton).toBeDisabled();
        });
    });

    const editedPrecomputed = (status: string) =>
        ({
            _id: '123',
            status,
            data: {},
            name: 'test',
            jobId: 'job_123',
            webServiceUrl: 'http://example.com',
            sourceColumns: ['field1'],
            subPath: '',
            startedAt: '2025-01-01',
        }) as PrecomputedFormProps['initialValues'];

    it('shows the missing fields on save, without saving', async () => {
        render(<PrecomputedForm {...defaultProps} />);
        // the dock shows the save button once the form changed
        await userEvent.type(screen.getByLabelText('fieldName *'), 'Graph');

        await userEvent.click(screen.getByRole('button', { name: 'save' }));

        // the source columns and the web service URL
        await waitFor(() =>
            expect(screen.getAllByText('error_field_required')).toHaveLength(2),
        );
        expect(createPrecomputed).not.toHaveBeenCalled();
    });

    it('offers to cancel a running precomputation', () => {
        render(
            <PrecomputedForm
                {...defaultProps}
                initialValues={editedPrecomputed('IN_PROGRESS')}
            />,
        );
        expect(
            screen.getByRole('button', { name: 'cancel_precomputation' }),
        ).toBeInTheDocument();
    });

    it('shows the results of a finished precomputation', () => {
        render(
            <PrecomputedForm
                {...defaultProps}
                initialValues={editedPrecomputed('FINISHED')}
            />,
        );
        expect(screen.getByRole('link', { name: 'see_data' })).toHaveAttribute(
            'href',
            '/data/existing/precomputation?precomputation=123',
        );
        expect(
            screen.queryByRole('button', { name: 'cancel_precomputation' }),
        ).not.toBeInTheDocument();
    });

    it('offers no result before the first run', () => {
        render(
            <PrecomputedForm
                {...defaultProps}
                initialValues={editedPrecomputed('')}
            />,
        );
        expect(
            screen.queryByRole('button', { name: 'download_data' }),
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole('link', { name: 'see_data' }),
        ).not.toBeInTheDocument();
    });
});
