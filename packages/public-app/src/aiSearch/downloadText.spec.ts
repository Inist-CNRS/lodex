import downloadFile from '@lodex/frontend-common/utils/downloadFile';
import { downloadText } from './downloadText';

jest.mock('@lodex/frontend-common/utils/downloadFile', () => jest.fn());

// jsdom's Blob has no text()
const readBlob = (blob: Blob) =>
    new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsText(blob);
    });

describe('downloadText', () => {
    it('saves the text as a UTF-8 text file with the shared helper (file-saver)', async () => {
        await downloadText('Les anneaux', 'Saturne-2026-12-10.txt');

        expect(downloadFile).toHaveBeenCalledTimes(1);
        const [blob, name] = (downloadFile as unknown as jest.Mock).mock
            .calls[0];
        expect(name).toBe('Saturne-2026-12-10.txt');
        expect(blob.type).toBe('text/plain;charset=utf-8');
        expect(await readBlob(blob)).toBe('Les anneaux');
    });
});
