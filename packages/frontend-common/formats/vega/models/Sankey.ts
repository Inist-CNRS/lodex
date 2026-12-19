import cloneDeep from 'lodash/cloneDeep';
import template from './json/sankey.vg.json';

export const defaultArgs = {
    height: 800,
    maxLevels: 0,
    minOccurrences: 1,
    maxNodes: 0,
    nodeWidth: 15,
    nodeGap: 2,
    fontSize: 12,
    centered: false,
    flowOpacity: 30,
    colors: template.scales[1].range.join(' '),
    levelTitles: '',
    tooltip: true,
    labels: true,
    legend: true,
    advancedMode: false,
    advancedModeSpec: null as string | null,
};

export type SankeyArgs = Partial<typeof defaultArgs>;

export const buildSankeySpec = (
    args: SankeyArgs,
    translate: (key: string) => string,
) => {
    const options = { ...defaultArgs, ...args };
    const model = cloneDeep(template);
    model.height = Math.max(
        200,
        Math.min(5000, Number(options.height) || defaultArgs.height),
    );
    const signals: Record<string, unknown> = {
        tips: options.tooltip,
        unavailable: translate('sankey_unavailable'),
        centered: options.centered,
        nodeWidth: Math.min(80, Math.max(1, options.nodeWidth)),
        pad: Math.min(50, Math.max(0, options.nodeGap)),
        fontSize: Math.min(40, Math.max(6, options.fontSize)),
        flowOpacity: Math.min(100, Math.max(0, options.flowOpacity)) / 100,
        labels: options.labels,
        levelTitle: translate('sankey_level'),
        items: translate('sankey_items'),
        titles: options.levelTitles.split(';').map((title) => title.trim()),
    };
    for (const signal of model.signals) {
        if (Object.hasOwn(signals, signal.name))
            Object.assign(signal, { value: signals[signal.name] });
    }
    const palette = options.colors.trim();
    if (palette) model.scales[1].range = palette.split(/\s+/);
    if (!options.legend) model.legends = [];
    else model.legends[0].title = translate('sankey_occurrences');
    for (const mark of model.marks) {
        const tooltip = mark.encode.update.tooltip;
        if (tooltip)
            tooltip.signal = tooltip.signal
                .replace("'Occurrences'", () =>
                    JSON.stringify(translate('sankey_occurrences')),
                )
                .replace("'Documents'", () =>
                    JSON.stringify(translate('sankey_documents')),
                )
                .replace("'Share'", () =>
                    JSON.stringify(translate('sankey_share')),
                );
    }
    return model;
};
