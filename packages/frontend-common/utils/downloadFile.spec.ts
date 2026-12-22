import downloadFile from './downloadFile';

describe('downloadFile', () => {
    const createObjectURL = jest.fn(() => 'blob:lodex');
    const revokeObjectURL = jest.fn();
    const original = {
        createObjectURL: URL.createObjectURL,
        revokeObjectURL: URL.revokeObjectURL,
    };

    beforeEach(() => {
        jest.useFakeTimers();
        // not implemented by jsdom
        Object.assign(URL, { createObjectURL, revokeObjectURL });
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
        Object.assign(URL, original);
    });

    it('downloads the blob under its name at once, then frees it', () => {
        const clicked: HTMLAnchorElement[] = [];
        jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
            function (this: HTMLAnchorElement) {
                clicked.push(this);
            },
        );
        const blob = new Blob(['hello']);

        downloadFile(blob, 'discussion.txt');

        // synchronous: nothing is loaded at the time of the click, which would
        // fail in a tab opened before a deploy
        expect(clicked).toHaveLength(1);
        expect(clicked[0].download).toBe('discussion.txt');
        expect(clicked[0].href).toBe('blob:lodex');
        expect(createObjectURL).toHaveBeenCalledWith(blob);
        expect(revokeObjectURL).not.toHaveBeenCalled();

        jest.runAllTimers();
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:lodex');
    });
});
