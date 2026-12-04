import type { DatasetSourceTab } from '../upload/DatasetSourceInput';

export const getDataSummary = (
    {
        tab,
        fileNames,
        url,
    }: { tab: DatasetSourceTab; fileNames: string[]; url: string },
    translate: (key: string) => string,
): string => {
    if (tab === 'file') {
        return fileNames.join(', ');
    }
    return tab === 'url' ? url : translate('upload_by_text');
};
