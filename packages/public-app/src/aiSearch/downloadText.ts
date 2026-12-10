import downloadFile from '@lodex/frontend-common/utils/downloadFile';

// saves a text as a file, from the browser (file-saver frees the file only
// once the browser has it)
export const downloadText = (text: string, fileName: string): Promise<void> =>
    downloadFile(
        new Blob([text], { type: 'text/plain;charset=utf-8' }),
        fileName,
    );
