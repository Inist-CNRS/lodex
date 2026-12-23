import cloneDeep from 'lodash/cloneDeep';
import template from './json/word_cloud.vg.json';

export const defaultArgs = {
    params: { maxSize: 1000, orderBy: 'value/desc' },
    length: 1,
    exclude: '',
    threshold: 1,
    limit: 80,
    height: 430,
    minFont: 12,
    maxFont: 58,
    gap: 2,
    angle: 'flat',
    tooltip: true,
    colors: template.scales[0].range.join(' '),
    advancedMode: false,
    advancedModeSpec: null as string | null,
};
export type WordCloudArgs = Partial<typeof defaultArgs>;

export const buildWordCloudSpec = (
    args: WordCloudArgs,
    translate: (key: string) => string,
) => {
    const o = { ...defaultArgs, ...args };
    const model = cloneDeep(template);
    model.height = o.height;
    const signals: Record<string, unknown> = {
        excluded: o.exclude
            .split(/[;\n]/)
            .map((s) => s.trim())
            .filter(Boolean),
        minLength: o.length,
        minCount: o.threshold,
        limitTerms: o.limit,
        angle: o.angle === 'vertical' ? 90 : o.angle === 'diagonal' ? 45 : 0,
        minFont: Math.min(o.minFont, o.maxFont),
        maxFont: Math.max(o.minFont, o.maxFont),
        emptyText: translate('wc_empty'),
    };
    for (const signal of model.signals)
        Object.assign(signal, { value: signals[signal.name] });
    if (o.colors.trim()) model.scales[0].range = o.colors.trim().split(/\s+/);
    const mark = model.marks[0];
    if (mark.transform) mark.transform[0].padding = o.gap;
    const tooltip = mark.encode.update.tooltip;
    if (tooltip)
        tooltip.signal = o.tooltip
            ? `{${JSON.stringify(translate('wc_term'))}: datum.term, ${JSON.stringify(translate('wc_count'))}: datum.count}`
            : 'null';
    return model;
};
