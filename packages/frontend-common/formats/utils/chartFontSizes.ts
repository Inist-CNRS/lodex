export const isValidChartFontSize = (size?: number): size is number =>
    typeof size === 'number' &&
    Number.isInteger(size) &&
    size >= 1 &&
    size <= 100;

export const chartFontConfig = (
    axisLabelFontSize?: number,
    legendFontSize?: number,
) => ({
    ...(isValidChartFontSize(axisLabelFontSize)
        ? { axis: { labelFontSize: axisLabelFontSize } }
        : {}),
    ...(isValidChartFontSize(legendFontSize)
        ? { legend: { labelFontSize: legendFontSize } }
        : {}),
});

type VegaMark = {
    type: string;
    name?: string;
    marks?: VegaMark[];
    encode?: { enter?: Record<string, unknown> };
};

export const setVegaTextFontSize = (
    marks: VegaMark[],
    size: number | undefined,
    name?: string,
    defaultSize?: number,
) => {
    for (const mark of marks) {
        if (
            mark.type === 'text' &&
            (name === undefined || mark.name === name)
        ) {
            const enter = mark.encode?.enter;
            if (enter) {
                if (isValidChartFontSize(size)) {
                    enter.fontSize = { value: size };
                } else if (defaultSize !== undefined) {
                    enter.fontSize = { value: defaultSize };
                } else {
                    delete enter.fontSize;
                }
            }
        }
        if (mark.marks) {
            setVegaTextFontSize(mark.marks, size, name, defaultSize);
        }
    }
};

/** Optional center overrides for ring charts, with both lines fitted to the hole. */
export const ringCenterStyles = ({
    font,
    hole,
    formattedTotal,
    hasCaption,
    centerValueFontSize,
    centerTextFontSize,
}: {
    font: number;
    hole: string;
    formattedTotal: string;
    hasCaption: boolean;
    centerValueFontSize?: number;
    centerTextFontSize?: number;
}) => {
    if (
        !isValidChartFontSize(centerValueFontSize) &&
        !(hasCaption && isValidChartFontSize(centerTextFontSize))
    ) {
        return undefined;
    }
    const valueSize = isValidChartFontSize(centerValueFontSize)
        ? centerValueFontSize
        : font * 1.6;
    const captionSize = isValidChartFontSize(centerTextFontSize)
        ? centerTextFontSize
        : font;
    const value = `max(1,min(${valueSize},(${hole})*1.6/(max(1,length(${formattedTotal}))*.62),(${hole})*.55))`;
    const caption = `max(1,min(${captionSize},(${hole})*.4))`;
    return {
        value: {
            fontSize: { expr: value },
            baseline: 'middle',
            dy: hasCaption ? { expr: `-(${caption})*.65` } : 0,
        },
        caption: {
            fontSize: { expr: caption },
            baseline: 'middle',
            dy: { expr: `(${value})*.65` },
        },
        captionSize: caption,
    };
};
