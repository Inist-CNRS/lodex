import { TextField } from '@mui/material';
import { isValidChartFontSize } from '../../chartFontSizes';

type Props = {
    label: string;
    value?: number;
    defaultSize?: number;
    onChange: (size: number | undefined) => void;
};

const ChartFontSizeField = ({
    label,
    value,
    defaultSize = 10,
    onChange,
}: Props) => (
    <TextField
        fullWidth
        type="number"
        label={label}
        value={isValidChartFontSize(value) ? value : ''}
        placeholder={String(defaultSize)}
        InputLabelProps={{ shrink: true }}
        inputProps={{ min: 1, max: 100, step: 1 }}
        onChange={(event) => {
            const size = event.target.value;
            if (size === '') {
                onChange(undefined);
            } else if (isValidChartFontSize(Number(size))) {
                onChange(Number(size));
            }
        }}
    />
);

export default ChartFontSizeField;
