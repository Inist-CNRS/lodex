export const precomputed = (routine: string) => [
    {
        operation: 'PRECOMPUTED',
        args: [
            { name: 'precomputed', value: 'vector' },
            { name: 'routine', value: routine },
        ],
    },
];

export const routine = (value: string) => [
    { operation: 'ROUTINE', args: [{ name: 'value', value }] },
];

// The labels of the form show these keys (TestI18N renders the keys) in this
// order. Each key must be shown.
export const expectLabelsInOrder = (keys: string[]) => {
    const labels = Array.from(document.querySelectorAll('label')).map(
        (label) => label.textContent ?? '',
    );
    const positions = keys.map((key) =>
        labels.findIndex((text) => text.includes(key)),
    );
    expect(positions).not.toContain(-1);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
};
