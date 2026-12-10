import { Checkbox, TextField, FormControlLabel } from '@mui/material';
import { useTranslate } from '../../../i18n/I18NContext';

import { FormatDefaultParamsFieldSet } from '../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../utils/components/field-set/FormatGroupedFieldSet';
import { DEFAULT_PAGE_SIZE } from '../resources-common/pageSize';
import MaxResourcesField from '../resources-common/MaxResourcesField';
import { appliesMaxResources } from '../resources-common/resourcesLimit';
import SimilarityFieldSet from '../resources-common/SimilarityFieldSet';
import type { ResourcesListArgs } from '../resources-common/types';
import { useResourcesListHandlers } from '../resources-common/useResourcesListHandlers';
import withSimilarSource from '../resources-common/withSimilarSource';
import { DisplayedInfoSettingsFromStore } from '../resources-common/DisplayedInfoSettings';
import { LoadMoreModeSelect } from '../resources-common/LoadMoreModeSelect';
import { LinesSettings } from '../resources-common/LinesSettings';

export const defaultArgs = {
    allowToLoadMore: true,
    pageSize: DEFAULT_PAGE_SIZE,
    openInNewTab: false,
    params: {
        maxSize: DEFAULT_PAGE_SIZE,
        orderBy: 'value/asc',
    },
};

type ResourcesAccordionAdminProps = {
    args?: ResourcesListArgs;
    onChange: (args: ResourcesListArgs) => void;
};

type ResourcesAccordionAdminContentProps = ResourcesAccordionAdminProps & {
    isSimilar: boolean;
    isKnownSource: boolean;
};

const ResourcesAccordionAdminContent = ({
    args = defaultArgs,
    onChange,
    isSimilar,
    isKnownSource,
}: ResourcesAccordionAdminContentProps) => {
    const { translate } = useTranslate();
    const {
        toggleAllowToLoadMore,
        toggleOpenInNewTab,
        handlePageSize,
        handleLoadMoreMode,
    } = useResourcesListHandlers(args, onChange);

    const { allowToLoadMore, pageSize, openInNewTab } = args;

    return (
        <FormatGroupedFieldSet>
            <FormatDefaultParamsFieldSet defaultExpanded>
                {isKnownSource && (
                    <DisplayedInfoSettingsFromStore
                        args={args}
                        onChange={onChange}
                    />
                )}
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
                {(isSimilar ||
                    (allowToLoadMore ?? defaultArgs.allowToLoadMore)) && (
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
                <LinesSettings args={args} onChange={onChange} />
                <TextField
                    label={translate('items_per_page')}
                    onChange={handlePageSize}
                    value={pageSize || defaultArgs.pageSize}
                    type="number"
                    fullWidth
                />
                {appliesMaxResources(
                    isSimilar,
                    allowToLoadMore ?? defaultArgs.allowToLoadMore,
                ) && (
                    <MaxResourcesField
                        args={args}
                        onChange={onChange}
                        isSimilar={isSimilar}
                    />
                )}
            </FormatDefaultParamsFieldSet>
            {isSimilar && (
                <SimilarityFieldSet args={args} onChange={onChange} />
            )}
        </FormatGroupedFieldSet>
    );
};

export default withSimilarSource(ResourcesAccordionAdminContent);
