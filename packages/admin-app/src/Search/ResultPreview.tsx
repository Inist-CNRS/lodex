import { useState } from 'react';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Box, IconButton, Typography } from '@mui/material';

import ExpandableResourceCard from '@lodex/frontend-common/formats/utils/components/ExpandableResourceCard';
import {
    clampLines,
    type Lines,
} from '@lodex/frontend-common/formats/utils/lines';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type Slot = 'title' | 'subtitle' | 'description' | 'detail1' | 'detail2';

type SlotField = { name: string; label: string } | null;

export const toText = (value: unknown): string => {
    if (value === null || value === undefined) {
        return '';
    }
    if (Array.isArray(value)) {
        return value.map(toText).join(', ');
    }
    if (typeof value === 'object') {
        return JSON.stringify(value);
    }
    return String(value);
};

// The slot names are drawn before each value, on the class names the public
// search result uses, so the card itself stays the one of the site.
const slotClassNames: Record<Slot, string> = {
    title: 'search-result-title',
    subtitle: 'search-result-detail-3',
    description: 'search-result-description',
    detail1: 'search-result-detail1',
    detail2: 'search-result-detail2',
};

const slotLabelKeys: Record<Slot, string> = {
    title: 'slot_title',
    subtitle: 'slot_subtitle',
    description: 'slot_description',
    detail1: 'slot_detail_1',
    detail2: 'slot_detail_2',
};

const detailSx = {
    flex: '1 0 0',
    paddingRight: '1rem',
};

const detailsSx = {
    display: 'flex',
    fontSize: 'smaller',
    color: '#555',
};

type ResultPreviewProps = {
    lines: Record<string, unknown>[];
    slotFields: Record<Slot, SlotField>;
    slotLines?: Lines;
};

export function ResultPreview({
    lines,
    slotFields,
    slotLines,
}: ResultPreviewProps) {
    const { translate } = useTranslate();
    const [index, setIndex] = useState(0);
    const current = Math.max(0, Math.min(index, lines.length - 1));
    const line = lines[current];

    const textOf = (slot: Slot) => {
        const field = slotFields[slot];
        if (!field) {
            return undefined;
        }
        return line ? toText(line[field.name]) : field.label;
    };

    const subtitle = textOf('subtitle');
    const detail1 = textOf('detail1');
    const detail2 = textOf('detail2');

    const tagsSx = Object.fromEntries(
        (Object.keys(slotClassNames) as Slot[]).map((slot) => [
            `& .${slotClassNames[slot]}::before`,
            {
                content: JSON.stringify(translate(slotLabelKeys[slot])),
                display: 'inline-block',
                marginRight: 1,
                paddingX: 0.5,
                borderRadius: 0.5,
                // neutral: the slot names must not look like the content
                backgroundColor: 'grey.200',
                color: 'text.secondary',
                fontSize: '0.65rem',
                fontStyle: 'normal',
                fontWeight: 'bold',
                textTransform: 'uppercase',
                verticalAlign: 'middle',
            },
        ]),
    );

    return (
        <Box>
            <Typography
                variant="overline"
                color="text.secondary"
                fontWeight="bold"
                component="p"
            >
                {translate('result_preview')}
            </Typography>
            {lines.length > 0 && (
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <IconButton
                        size="small"
                        color="primary"
                        aria-label={translate('previous')}
                        disabled={current === 0}
                        onClick={() => setIndex(current - 1)}
                    >
                        <ChevronLeftIcon />
                    </IconButton>
                    <Typography variant="body2">
                        {translate('result_preview_example', {
                            index: current + 1,
                        })}
                    </Typography>
                    <IconButton
                        size="small"
                        color="primary"
                        aria-label={translate('next')}
                        disabled={current >= lines.length - 1}
                        onClick={() => setIndex(current + 1)}
                    >
                        <ChevronRightIcon />
                    </IconButton>
                </Box>
            )}

            <Box
                maxWidth={600}
                sx={{
                    ...tagsSx,
                    ...(line
                        ? {}
                        : {
                              '& .search-result': {
                                  color: 'text.secondary',
                                  fontStyle: 'italic',
                              },
                          }),
                }}
            >
                <ExpandableResourceCard
                    title={textOf('title')}
                    description={textOf('description')}
                    lines={slotLines}
                    beforeDescription={(cardLines) =>
                        subtitle && (
                            <Box
                                sx={detailsSx}
                                className="search-result-detail-third"
                            >
                                <Box
                                    sx={{
                                        ...detailSx,
                                        ...clampLines(cardLines.subtitle),
                                    }}
                                    className={slotClassNames.subtitle}
                                >
                                    {subtitle}
                                </Box>
                            </Box>
                        )
                    }
                    afterDescription={(cardLines) =>
                        (detail1 || detail2) && (
                            <Box sx={detailsSx}>
                                {detail1 && (
                                    <Box
                                        className={slotClassNames.detail1}
                                        sx={{
                                            ...detailSx,
                                            ...clampLines(cardLines.details),
                                        }}
                                    >
                                        {detail1}
                                    </Box>
                                )}
                                {detail2 && (
                                    <Box
                                        className={slotClassNames.detail2}
                                        sx={{
                                            ...detailSx,
                                            ...clampLines(cardLines.details),
                                        }}
                                    >
                                        {detail2}
                                    </Box>
                                )}
                            </Box>
                        )
                    }
                />
            </Box>

            {!line && (
                <Typography variant="body2" color="text.secondary">
                    {translate('result_preview_no_data')}
                </Typography>
            )}
        </Box>
    );
}
