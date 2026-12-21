import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { Checkbox, FormControlLabel, TextField } from '@mui/material';

import { useTranslate } from '../../../i18n/I18NContext';
import { FormatFieldSet } from '../../utils/components/field-set/FormatFieldSets';
import { parseSimilarityInput } from './similarity';
import type { ResourcesListArgs } from './types';
import { withParam } from './withParam';

const SimilarityFieldSet = <A extends ResourcesListArgs>({
    args,
    onChange,
}: {
    args: A;
    onChange: (args: A) => void;
}) => {
    const { translate } = useTranslate();
    const storedMinSimilarity = args.params?.minSimilarity;
    const [minSimilarityText, setMinSimilarityText] = useState(
        storedMinSimilarity?.toString() ?? '',
    );

    // Resync the text when args change from outside (e.g. the format is reset),
    // but keep what the admin is typing when it already matches the stored value.
    useEffect(() => {
        setMinSimilarityText((text) =>
            (parseSimilarityInput(text) ?? null) ===
            (storedMinSimilarity ?? null)
                ? text
                : storedMinSimilarity?.toString() ?? '',
        );
    }, [storedMinSimilarity]);

    const setMinSimilarity = useCallback(
        (value?: number) =>
            onChange(withParam(args, 'minSimilarity', value ?? null)),
        [onChange, args],
    );

    // The text is kept locally so intermediate input such as "0," can be
    // typed. An empty or invalid input clears the setting, so what is saved
    // always matches what the field shows (an invalid field is shown in error).
    const handleMinSimilarity = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const text = event.target.value;
            setMinSimilarityText(text);
            setMinSimilarity(parseSimilarityInput(text));
        },
        [setMinSimilarity],
    );

    const toggleShowMinSimilarity = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            onChange({ ...args, showMinSimilarity: event.target.checked });
        },
        [onChange, args],
    );

    return (
        <FormatFieldSet
            title="similarity_section"
            id="format-field-set-similarity"
            defaultExpanded
        >
            <TextField
                label={translate('similar_min_similarity')}
                onChange={handleMinSimilarity}
                value={minSimilarityText}
                error={
                    minSimilarityText.trim() !== '' &&
                    parseSimilarityInput(minSimilarityText) === undefined
                }
                fullWidth
            />
            <FormControlLabel
                control={
                    <Checkbox
                        onChange={toggleShowMinSimilarity}
                        checked={args.showMinSimilarity ?? false}
                        // The sentence only shows an explicit minimum.
                        disabled={storedMinSimilarity == null}
                    />
                }
                label={translate('similar_show_min_similarity')}
            />
        </FormatFieldSet>
    );
};

export default SimilarityFieldSet;
