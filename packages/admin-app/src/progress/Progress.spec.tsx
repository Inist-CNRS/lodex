import { screen, waitFor } from '@testing-library/react';

import { ProgressComponent as Progress } from './Progress';
import { ProgressStatus } from '@lodex/common';
import { render, userEvent } from '../test-utils';
import fetch from '@lodex/frontend-common/fetch/fetch';

jest.mock('@lodex/frontend-common/fetch/fetch');

describe('Progress', () => {
    const defaultProps = {
        loadProgress: () => null,
        clearProgress: () => null,
        progress: {
            status: ProgressStatus.STARTING,
            target: 0,
            progress: 0,
        },
    };

    const renderProgress = (progress: object, props: object = {}) =>
        render(
            <Progress
                {...defaultProps}
                {...props}
                progress={{ ...defaultProps.progress, ...progress }}
            />,
        );

    it('should stay closed while no job runs', () => {
        renderProgress({ status: ProgressStatus.PENDING });

        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('should show the status of the running job, without a way to close it', () => {
        renderProgress({});

        expect(
            screen.getByRole('dialog', { name: ProgressStatus.STARTING }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('should render the progress and its percentage', () => {
        renderProgress({ target: 3400, progress: 1200 });

        expect(screen.getByText('1,200 / 3,400')).toBeInTheDocument();
        expect(screen.getByText('35 %')).toBeInTheDocument();
        expect(screen.getByRole('progressbar')).toHaveAttribute(
            'aria-valuenow',
            '35',
        );
    });

    it('should render progress with no target', () => {
        renderProgress({ target: null, progress: 700 });

        expect(screen.getByText('700')).toBeInTheDocument();
        expect(screen.queryByText(/%/)).toBeNull();
    });

    it('should render progress with no target and text', () => {
        renderProgress({ target: null, progress: 700, label: 'lines' });

        expect(screen.getByText('700 lines')).toBeInTheDocument();
    });

    it('should render the symbol if specified, without a second percentage', () => {
        renderProgress({ target: 100, progress: 70, symbol: '%' });

        expect(screen.getByText('70 / 100 %')).toBeInTheDocument();
        expect(screen.queryByText('70 %')).toBeNull();
    });

    it('should tell that the job failed, until closed', async () => {
        const clearProgress = jest.fn();
        renderProgress(
            { status: ProgressStatus.INDEXATION, error: true },
            { clearProgress },
        );

        expect(screen.getByRole('alert')).toHaveTextContent('progress_error');

        await userEvent.click(
            screen.getByRole('button', { name: 'progress_close' }),
        );

        expect(clearProgress).toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });
});

describe('Progress on load', () => {
    const fetchMock = fetch as unknown as jest.Mock;

    beforeEach(() => {
        fetchMock.mockReset();
    });

    const props = {
        loadProgress: () => null,
        clearProgress: () => null,
        progress: { status: ProgressStatus.PENDING },
    };

    it('should show a job already running when the page loads', async () => {
        fetchMock.mockResolvedValue({
            response: {
                status: ProgressStatus.INDEXATION,
                target: 1000,
                progress: 700,
                isBackground: false,
            },
        });
        render(
            <Progress {...props} progressRequest={{ url: '/api/progress' }} />,
        );

        expect(await screen.findByText('700 / 1,000')).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledWith({ url: '/api/progress' });
    });

    it('should not ask for the progress when logged out', () => {
        render(<Progress {...props} />);

        expect(fetchMock).not.toHaveBeenCalled();
    });
});
