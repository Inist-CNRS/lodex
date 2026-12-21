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
import {
    appliesMaxResources,
    toLoadMoreMode,
} from '../resources-common/resourcesLimit';
import SimilarityFieldSet from '../resources-common/SimilarityFieldSet';
import { DEFAULT_MIN_SIMILARITY } from '../resources-common/similarity';
import type {
    LoadMoreMode,
    ResourcesListArgs,
} from '../resources-common/types';
import { useResourcesListHandlers } from '../resources-common/useResourcesListHandlers';
import withSimilarSource from '../resources-common/withSimilarSource';
import { DisplayedInfoSettingsFromStore } from '../resources-common/DisplayedInfoSettings';
import { LoadMoreModeSelect } from '../resources-common/LoadMoreModeSelect';
import { LinesSettings } from '../resources-common/LinesSettings';

export const defaultArgs = {
    allowToLoadMore: true,
    pageSize: DEFAULT_PAGE_SIZE,
    itemsPerRow: 3,
    spaceWidth: '30%',
    openInNewTab: false,
    params: {
        maxSize: DEFAULT_PAGE_SIZE,
        orderBy: 'value/asc',
        minSimilarity: DEFAULT_MIN_SIMILARITY,
    },
};

// A grid card is narrower than a search result: a longer title and summary,
// about the 100 and 400 characters it was cut to before the lines setting.
export const GRID_DEFAULT_LINES = {
    title: 3,
    subtitle: 0,
    summary: 6,
    details: 0,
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

// The sentence under the rows, after how the next resources show
const PAGE_SUMMARY_KEYS: Record<LoadMoreMode, string> = {
    button: 'resources_grid_page_summary',
    infiniteScroll: 'resources_grid_page_summary_infiniteScroll',
    pagination: 'resources_grid_page_summary_pagination',
    sidePanel: 'resources_grid_page_summary_sidePanel',
};

type ResourcesGridArgs = ResourcesListArgs & {
    itemsPerRow?: number;
    spaceWidth?: string;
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

    const { allowToLoadMore, openInNewTab } = args;
    // similar resources always paginate, the checkbox is hidden for them
    const canLoadMore = appliesMaxResources(
        isSimilar,
        allowToLoadMore ?? defaultArgs.allowToLoadMore,
    );
    const mode = toLoadMoreMode(canLoadMore, args.loadMoreMode);
    // infinite scroll has no pages: the rows are loaded with each scroll
    const [rowsLabel, rowsHelp] =
        mode === 'infiniteScroll'
            ? [
                  'resources_grid_rows_per_scroll',
                  'resources_grid_rows_per_scroll_help',
              ]
            : [
                  'resources_grid_rows_per_page',
                  'resources_grid_rows_per_page_help',
              ];
    const summaryKey = canLoadMore
        ? PAGE_SUMMARY_KEYS[mode]
        : 'resources_grid_page_summary_no_more';

    return (
        <FormatGroupedFieldSet>
            <FormatDefaultParamsFieldSet defaultExpanded>
                {isKnownSource && (
                    <DisplayedInfoSettingsFromStore
                        args={args}
                        onChange={onChange}
                    />
                )}
                <LinesSettings
                    args={args}
                    onChange={onChange}
                    defaults={GRID_DEFAULT_LINES}
                />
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
                    <LoadMoreModeSelect
                        value={args.loadMoreMode}
                        onChange={handleLoadMoreMode}
                    />
                )}
                <TextField
                    label={
                        <LabelWithHelp
                            label={translate(rowsLabel)}
                            help={translate(rowsHelp)}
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
                        summaryKey,
                        // the saved page size, as the site shows it: a field
                        // saved before the rows may not fill its last row
                        { count: toPageSize(args.pageSize) },
                    )}
                </Typography>
                {canLoadMore && (
                    <MaxResourcesField
                        args={args}
                        onChange={onChange}
                        isSimilar={isSimilar}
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
            </FormatDefaultParamsFieldSet>
            {isSimilar && (
                <SimilarityFieldSet args={args} onChange={onChange} />
            )}
        </FormatGroupedFieldSet>
    );
};

export default withSimilarSource(ResourcesGridAdminContent);
