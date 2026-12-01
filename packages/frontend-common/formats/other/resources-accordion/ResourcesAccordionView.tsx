import { useMemo } from 'react';
import compose from 'recompose/compose';
import { isLocalURL, getResourceUri } from '@lodex/common';

import ExpandableResourceCard, {
    ellipsis,
    expandedSx,
} from '../../utils/components/ExpandableResourceCard';
import {
    ResourceDetails,
    ResourceSubtitle,
} from '../../utils/components/ResourceDetails';
import injectData from '../../injectData';
import stylesToClassname from '../../../utils/stylesToClassName';
import {
    MinSimilaritySentence,
    SimilarityDegree,
} from '../resources-common/SimilarityParts';
import { ResourcesLoadMore } from '../resources-common/ResourcesLoadMore';
import {
    hasSimilarity,
    useResourcesPagination,
} from '../resources-common/useResourcesPagination';
import { getDisplayedInfo } from '../resources-common/displayedInfo';
import { isKnownResourcesSource } from '../resources-common/similarity';
import { ResourcesExportMenu } from '../resources-common/ResourcesExportMenu';
import type {
    LoadMoreMode,
    Resource,
    ResourcesField,
    SourceResource,
} from '../resources-common/types';

const styles = stylesToClassname(
    {
        list: {
            margin: '0',
            padding: '0',
            listStyle: 'none',
        },
    },
    'resources-accordion',
);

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
        // @ts-expect-error TS2322
        <ul className={styles.list}>
            {items.map((entry, index) => {
                const { id, url } = entry;
                const { title, summary, subtitle, detail1, detail2 } =
                    getDisplayedInfo(entry, {
                        useSearchSyndication,
                        isKnownSource,
                    });
                return (
                    // the id keeps a card's unfolded state with its resource;
                    // the index keeps keys unique if a routine repeats an id
                    <li key={`${id}-${index}`}>
                        <ExpandableResourceCard
                            // the side panel repeats the first cards of the page
                            domId={inPanel ? `side-panel-${id}` : id}
                            title={title || 'n/a'}
                            description={summary}
                            {...(isLocalURL(id)
                                ? { to: getResourceUri({ uri: id }) }
                                : { href: url })}
                            target={openInNewTab ? '_blank' : undefined}
                            beforeDescription={
                                <ResourceSubtitle
                                    classPrefix="resources-accordion"
                                    subtitle={subtitle}
                                />
                            }
                            afterDescription={(expanded) => (
                                <>
                                    <ResourceDetails
                                        classPrefix="resources-accordion"
                                        detail1={detail1}
                                        detail2={detail2}
                                        detailSx={
                                            expanded ? expandedSx : ellipsis
                                        }
                                    />
                                    {hasSimilarity(entry) && (
                                        <SimilarityDegree
                                            classPrefix="resources-accordion"
                                            similarity={entry.similarity}
                                        />
                                    )}
                                </>
                            )}
                        />
                    </li>
                );
            })}
        </ul>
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
