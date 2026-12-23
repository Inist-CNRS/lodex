import { useMemo } from 'react';
import compose from 'recompose/compose';

import injectData from '../../injectData';
import {
    MinSimilaritySentence,
    NoSimilarResources,
} from '../resources-common/SimilarityParts';
import { ResourcesLoadMore } from '../resources-common/ResourcesLoadMore';
import { ResourceCards } from '../resources-common/ResourceCards';
import { useResourcesPagination } from '../resources-common/useResourcesPagination';
import { isKnownResourcesSource } from '../resources-common/similarity';
import { ResourcesExportMenu } from '../resources-common/ResourcesExportMenu';
import type {
    LoadMoreMode,
    Resource,
    ResourcesField,
    SourceResource,
} from '../resources-common/types';
import type { Lines } from '../../utils/lines';

type LinkedResource = Resource & { id: string };

interface ResourcesAccordionViewProps {
    field?: ResourcesField;
    resource?: SourceResource;
    data: Resource[];
    total?: number;
    isLoading?: boolean;
    loadMoreMode?: LoadMoreMode;
    pageSize: number;
    openInNewTab: boolean;
    allowToLoadMore: boolean;
    filterFormatData(...args: unknown[]): unknown;
    params?: { minSimilarity?: number; maxResources?: number };
    showMinSimilarity?: boolean;
    useSearchSyndication?: boolean;
    lines?: Lines;
}

export const ResourcesAccordionView = ({
    field,
    resource,
    data,
    total,
    isLoading,
    loadMoreMode,
    pageSize,
    openInNewTab,
    allowToLoadMore,
    filterFormatData,
    params,
    showMinSimilarity,
    useSearchSyndication,
    lines,
}: ResourcesAccordionViewProps) => {
    const isKnownSource = isKnownResourcesSource(field?.transformers);
    // A resource without id has no card: leave it out of the counts too.
    const resources = useMemo(
        () => data.filter((entry): entry is LinkedResource => !!entry.id),
        [data],
    );
    const list = useResourcesPagination({
        data: resources,
        total,
        pageSize,
        allowToLoadMore,
        maxResources: params?.maxResources,
        filterFormatData,
        isLoading,
    });

    const renderList = (items: LinkedResource[], inPanel: boolean) => (
        <ResourceCards
            items={items}
            inPanel={inPanel}
            classPrefix="resources-accordion"
            openInNewTab={openInNewTab}
            useSearchSyndication={useSearchSyndication}
            isKnownSource={isKnownSource}
            lines={lines}
        />
    );

    return (
        <div>
            <ResourcesExportMenu
                field={field}
                resource={resource}
                data={list.data}
                total={list.total}
                allowToLoadMore={allowToLoadMore}
                maxResources={params?.maxResources}
            />
            <MinSimilaritySentence
                classPrefix="resources-accordion"
                isSimilarityMode={list.isSimilarityMode}
                show={showMinSimilarity}
                minSimilarity={params?.minSimilarity}
            />
            <NoSimilarResources
                classPrefix="resources-accordion"
                field={field}
                isEmpty={!list.isLoading && list.data.length === 0}
                minSimilarity={params?.minSimilarity}
            />
            <ResourcesLoadMore
                mode={loadMoreMode}
                list={list}
                classPrefix="resources-accordion"
                title={field?.label}
                renderList={renderList}
            />
        </div>
    );
};

type FormatData = { items?: Resource[]; total?: number } | null | undefined;

// injectData passes the routine response as formatData
export const ResourcesAccordionFromFormatData = ({
    formatData,
    ...props
}: Omit<ResourcesAccordionViewProps, 'data' | 'total'> & {
    formatData?: FormatData;
}) => (
    <ResourcesAccordionView
        {...props}
        data={formatData?.items ?? []}
        // no formatData: the routine is (re)loading
        isLoading={!formatData}
        total={formatData?.items ? formatData.total : 0}
    />
);

export default compose(
    // @ts-expect-error TS2345
    injectData(null, (field) => !!field, true),
    // @ts-expect-error TS2345
)(ResourcesAccordionFromFormatData);
