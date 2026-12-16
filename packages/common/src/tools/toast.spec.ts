import { toast as reactToast } from 'react-toastify';

import { toast } from './toast';

jest.mock('react-toastify', () => ({ toast: jest.fn() }));

describe('toast', () => {
    beforeEach(() => {
        jest.mocked(reactToast).mockClear();
    });

    it('keeps an error open for 15 s', () => {
        toast('boom', { type: 'error' });

        expect(reactToast).toHaveBeenCalledWith(
            'boom',
            expect.objectContaining({ type: 'error', autoClose: 15000 }),
        );
    });

    it('leaves the options of a success unchanged', () => {
        toast('ok', { type: 'success' });

        expect(reactToast).toHaveBeenCalledWith('ok', { type: 'success' });
    });

    it('keeps the other options of an error', () => {
        toast('boom', {
            type: 'error',
            toastId: 'import',
            position: 'top-right',
        });

        expect(reactToast).toHaveBeenCalledWith(
            'boom',
            expect.objectContaining({
                toastId: 'import',
                position: 'top-right',
                autoClose: 15000,
            }),
        );
    });

    it('accepts no options', () => {
        toast('info', undefined);

        expect(reactToast).toHaveBeenCalledWith('info', undefined);
    });
});
