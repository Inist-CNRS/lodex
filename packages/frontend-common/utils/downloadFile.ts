// Safari reads the blob after the click: its url is freed much later
const REVOKE_DELAY_MS = 40000;

export default (blob: Blob, name: string): void => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), REVOKE_DELAY_MS);
};
