import { useCallback, type ChangeEvent } from 'react';
import {
    Box,
    MenuItem,
    Checkbox,
    TextField,
    FormControlLabel,
    Tooltip,
    Typography,
} from '@mui/material';
import HelpIcon from '@mui/icons-material/HelpOutline';
import { useTranslate } from '../../../i18n/I18NContext';

import { FormatDefaultParamsFieldSet } from '../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../utils/components/field-set/FormatGroupedFieldSet';
import { DEFAULT_PAGE_SIZE, toPageSize } from '../resources-common/pageSize';
import MaxResourcesField from '../resources-common/MaxResourcesField';
import { appliesMaxResources } from '../resources-common/resourcesLimit';
import SimilarityFieldSet from '../resources-common/SimilarityFieldSet';
import type { ResourcesListArgs } from '../resources-common/types';
import { useResourcesListHandlers } from '../resources-common/useResourcesListHandlers';
import withSimilarSource from '../resources-common/withSimilarSource';
import { DisplayedInfoSettingsFromStore } from '../resources-common/DisplayedInfoSettings';
import { LoadMoreModeSelect } from '../resources-common/LoadMoreModeSelect';

export const defaultArgs = {
    allowToLoadMore: true,
    pageSize: DEFAULT_PAGE_SIZE,
    itemsPerRow: 3,
    spaceWidth: '30%',
    titleSize: 100,
    summarySize: 400,
    openInNewTab: false,
    params: {
        maxSize: DEFAULT_PAGE_SIZE,
        orderBy: 'value/asc',
    },
};

export const ITEMS_PER_ROW_CHOICES = [1, 2, 3, 5, 10];

// Fields saved before itemsPerRow store the card width as a percentage
// (spaceWidth): 30% → 3 per row, 80% → 1. Any other count is brought down
// to the closest menu choice, so the admin select always shows it.
export const toItemsPerRow = ({
    itemsPerRow,
    spaceWidth,
}: {
    itemsPerRow?: unknown;
    spaceWidth?: unknown;
}): number => {
    const count = parseFloat(String(itemsPerRow));
    const percent = parseFloat(String(spaceWidth));
    const perRow = count >= 1 ? count : percent > 0 ? 100 / percent : NaN;
    if (!(perRow >= 1)) {
        return defaultArgs.itemsPerRow;
    }
    return (
        ITEMS_PER_ROW_CHOICES.filter((choice) => choice <= perRow).pop() ?? 1
    );
};

// The old percentage for a count (3 → 30%), kept next to itemsPerRow so a
// Lodex without itemsPerRow still shows the grid it can.
export const toSpaceWidth = (itemsPerRow: number) =>
    `${Math.floor(10 / itemsPerRow) * 10}%`;

// The admin chooses rows, pageSize stores rows × per row so a page fills its
// rows: 2 rows of 3 → 6 resources. A field saved before the rows shows the
// rows its resources take: 6 in rows of 5 → 2 rows.
export const toRowsPerPage = (args: {
    pageSize?: unknown;
    itemsPerRow?: unknown;
    spaceWidth?: unknown;
}) => Math.max(1, Math.ceil(toPageSize(args.pageSize) / toItemsPerRow(args)));

const withPageSize = <A extends ResourcesListArgs>(
    args: A,
    pageSize: number,
) => ({
    ...args,
    pageSize,
    params: { ...args.params, maxSize: pageSize },
});

type ResourcesGridArgs = ResourcesListArgs & {
    itemsPerRow?: number;
    spaceWidth?: string;
    titleSize?: number;
    summarySize?: number;
};

type ResourcesGridAdminProps = {
    args?: ResourcesGridArgs;
    onChange: (args: ResourcesGridArgs) => void;
};

// A field label with a small help icon, the help shown on hover
const LabelWithHelp = ({ label, help }: { label: string; help: string }) => (
    <Box component="span" display="inline-flex" alignItems="center" gap={0.5}>
        {label}
        {/* above: below, it would hide the value */}
        <Tooltip placement="top" title={help}>
            {/* no tabIndex: MUI copies the label into the hidden outline
                notch. Not hidden from assistive technologies (MUI hides
                icons): its aria-label, the help, is read in the field name */}
            <HelpIcon
                aria-hidden={false}
                // the label shrinks to 75%: 1.25rem shows about 15px
                sx={{ fontSize: '1.25rem', color: 'text.secondary' }}
            />
        </Tooltip>
    </Box>
);

type ResourcesGridAdminContentProps = ResourcesGridAdminProps & {
    isSimilar: boolean;
    isKnownSource: boolean;
};

const ResourcesGridAdminContent = ({
    args = defaultArgs,
    onChange,
    isSimilar,
    isKnownSource,
}: ResourcesGridAdminContentProps) => {
    const { translate } = useTranslate();
    const { toggleAllowToLoadMore, toggleOpenInNewTab, handleLoadMoreMode } =
        useResourcesListHandlers(args, onChange);
    const itemsPerRow = toItemsPerRow(args);
    const rowsPerPage = toRowsPerPage(args);

    // the rows per page stay, the page size follows. A field saved before
    // the rows (not full rows) keeps its page size until its rows are edited:
    // no resource is dropped
    const handleItemsPerRow = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const newItemsPerRow = Number(event.target.value);
            const pageSize = toPageSize(args.pageSize);
            onChange({
                ...withPageSize(
                    args,
                    pageSize % itemsPerRow === 0
                        ? rowsPerPage * newItemsPerRow
                        : pageSize,
                ),
                itemsPerRow: newItemsPerRow,
                spaceWidth: toSpaceWidth(newItemsPerRow),
            });
        },
        [onChange, args, itemsPerRow, rowsPerPage],
    );

    const handleRowsPerPage = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const rows = parseInt(event.target.value, 10);
            // emptied: the rows of a new field, not 6 rows
            const newRowsPerPage = rows > 0 ? rows : toRowsPerPage(defaultArgs);
            onChange(withPageSize(args, newRowsPerPage * itemsPerRow));
        },
        [onChange, args, itemsPerRow],
    );

    const handleSummarySize = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            onChange({
                ...args,
                summarySize: parseInt(event.target.value, 10),
            });
        },
        [onChange, args],
    );

    const handleTitleSize = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            onChange({
                ...args,
                titleSize: parseInt(event.target.value, 10),
            });
        },
        [onChange, args],
    );

    const { allowToLoadMore, titleSize, summarySize, openInNewTab } = args;
    // similar resources always paginate, the checkbox is hidden for them
    const canLoadMore = appliesMaxResources(
        isSimilar,
        allowToLoadMore ?? defaultArgs.allowToLoadMore,
    );

    return (
        <FormatGroupedFieldSet>
            <FormatDefaultParamsFieldSet defaultExpanded>
                {isKnownSource && (
                    <DisplayedInfoSettingsFromStore
                        args={args}
                        onChange={onChange}
                    />
                )}
                <TextField
                    fullWidth
                    select
                    label={
                        <LabelWithHelp
                            label={translate('resources_grid_items_per_row')}
                            help={translate(
                                'resources_grid_items_per_row_help',
                            )}
                        />
                    }
                    onChange={handleItemsPerRow}
                    value={itemsPerRow}
                >
                    {ITEMS_PER_ROW_CHOICES.map((count) => (
                        <MenuItem key={count} value={count}>
                            {count}
                        </MenuItem>
                    ))}
                </TextField>
                <TextField
                    label={
                        <LabelWithHelp
                            label={translate('resources_grid_rows_per_page')}
                            help={translate(
                                'resources_grid_rows_per_page_help',
                            )}
                        />
                    }
                    onChange={handleRowsPerPage}
                    value={rowsPerPage}
                    type="number"
                    inputProps={{ min: 1 }}
                    fullWidth
                />
                {/* the result of the settings above, as the sentence under
                    the access settings of the configuration page */}
                <Typography width="100%" fontStyle="italic">
                    {translate(
                        // no "More results" button without load more
                        canLoadMore
                            ? 'resources_grid_page_summary'
                            : 'resources_grid_page_summary_no_more',
                        // the saved page size, as the site shows it: a field
                        // saved before the rows may not fill its last row
                        { count: toPageSize(args.pageSize) },
                    )}
                </Typography>
                {!isSimilar && (
                    <FormControlLabel
                        control={
                            <Checkbox
                                onChange={toggleAllowToLoadMore}
                                checked={
                                    allowToLoadMore ??
                                    defaultArgs.allowToLoadMore
                                }
                            />
                        }
                        label={translate('allow_to_load_more')}
                    />
                )}
                {canLoadMore && (
                    <MaxResourcesField
                        args={args}
                        onChange={onChange}
                        isSimilar={isSimilar}
                    />
                )}
                {canLoadMore && (
                    <LoadMoreModeSelect
                        value={args.loadMoreMode}
                        onChange={handleLoadMoreMode}
                    />
                )}
                <FormControlLabel
                    control={
                        <Checkbox
                            onChange={toggleOpenInNewTab}
                            checked={openInNewTab ?? defaultArgs.openInNewTab}
                        />
                    }
                    label={translate('open_in_new_tab')}
                />
                <TextField
                    label={translate('number_of_char_title')}
                    onChange={handleTitleSize}
                    value={titleSize || defaultArgs.titleSize}
                    type="number"
                    fullWidth
                />
                <TextField
                    label={translate('number_of_char_summary')}
                    onChange={handleSummarySize}
                    value={summarySize || defaultArgs.summarySize}
                    type="number"
                    fullWidth
                />
            </FormatDefaultParamsFieldSet>
            {isSimilar && (
                <SimilarityFieldSet args={args} onChange={onChange} />
            )}
        </FormatGroupedFieldSet>
    );
};

export default withSimilarSource(ResourcesGridAdminContent);
