import { Box, Typography } from '@mui/material';

import { useTranslate } from '../../../i18n/I18NContext';
import { LinesSelect } from '../../utils/components/LinesSelect';
import {
    DEFAULT_LINES,
    LINES_KEYS,
    toLines,
    type Lines,
    type LinesKey,
} from '../../utils/lines';

const LABEL_KEYS: Record<LinesKey, string> = {
    title: 'slot_title',
    subtitle: 'slot_subtitle',
    summary: 'slot_description',
    details: 'slot_details',
};

type LinesSettingsProps<A extends { lines?: Lines }> = {
    args: A;
    onChange: (args: A) => void;
    defaults?: Required<Lines>;
};

// The most lines of each information of the cards of a resources format.
export const LinesSettings = <A extends { lines?: Lines }>({
    args,
    onChange,
    defaults = DEFAULT_LINES,
}: LinesSettingsProps<A>) => {
    const { translate } = useTranslate();
    const lines = toLines(args.lines, defaults);
    return (
        <Box width="100%">
            <Typography variant="body2" color="text.secondary" mb={1}>
                {translate('max_lines')}
            </Typography>
            <Box display="flex" gap={2} flexWrap="wrap">
                {LINES_KEYS.map((key) => (
                    <LinesSelect
                        key={key}
                        label={translate(LABEL_KEYS[key])}
                        value={lines[key]}
                        onChange={(value) =>
                            onChange({
                                ...args,
                                lines: { ...lines, [key]: value },
                            })
                        }
                    />
                ))}
            </Box>
        </Box>
    );
};
