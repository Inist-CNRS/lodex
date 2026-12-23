import compose from 'recompose/compose';
import { connect } from 'react-redux';
import memoize from 'lodash/memoize';

import LodexResource from '../../utils/components/LodexResource';
import injectData from '../../injectData';
import stylesToClassname from '../../../utils/stylesToClassName';
import {
    MinSimilaritySentence,
    NoSimilarResources,
    SimilarityDegree,
} from '../resources-common/SimilarityParts';
import { ResourcesLoadMore } from '../resources-common/ResourcesLoadMore';
import { ResourceCards } from '../resources-common/ResourceCards';
import {
    hasSimilarity,
    useResourcesPagination,
} from '../resources-common/useResourcesPagination';
import { GRID_DEFAULT_LINES, toItemsPerRow } from './ResourcesGridAdmin';
import { toLines, type Lines } from '../../utils/lines';
import { getDisplayedInfo } from '../resources-common/displayedInfo';
import { isKnownResourcesSource } from '../resources-common/similarity';
import { ResourcesExportMenu } from '../resources-common/ResourcesExportMenu';
import type {
    LoadMoreMode,
    Resource,
    ResourcesField,
    SourceResource,
} from '../resources-common/types';

const createStyles = memoize((itemsPerRow: number) =>
    stylesToClassname(
        {
            list: {
                display: 'flex',
                flexWrap: 'wrap',
                margin: '0',
                padding: '0',
                listStyle: 'none',
                // between the cards only: none on the sides of the field
                gap: '1rem',
            },
            item: {
                listStyle: 'none',
                display: 'flex',
                padding: '0.5em',
                width: '100%',
                borderRadius: '2px',
                background: 'white',
                boxShadow: '0 2px 1px rgba(170, 170, 170, 0.25)',
                '@media all and (min-width: 40em)': {
                    width:
                        itemsPerRow === 1 ? '100%' : 'calc((100% - 1rem) / 2)',
                },
                '@media all and (min-width: 60em)': {
                    // the row shares its gaps
                    width: `calc((100% - ${itemsPerRow - 1}rem) / ${itemsPerRow})`,
                },
            },
            content: {
                backgroundColor: '#fff',
                display: 'flex',
                flexDirection: 'column',
                padding: '1em',
                width: '100%',
            },
        },
        'resources-grid',
    ),
);

interface ResourcesGridViewProps {
    field?: ResourcesField;
    resource?: SourceResource;
    data: Resource[];
    total?: number;
    isLoading?: boolean;
    loadMoreMode?: LoadMoreMode;
    pageSize: number;
    lines?: Lines;
    openInNewTab: boolean;
    itemsPerRow?: number;
    spaceWidth?: string;
    filterFormatData(...args: unknown[]): unknown;
    allowToLoadMore: boolean;
    params?: { minSimilarity?: number; maxResources?: number };
    showMinSimilarity?: boolean;
    useSearchSyndication?: boolean;
}

export const ResourcesGridView = ({
    field,
    resource,
    data,
    total,
    isLoading,
    loadMoreMode,
    pageSize: pageSizeArg,
    lines: linesArg,
    openInNewTab,
    itemsPerRow,
    spaceWidth,
    filterFormatData,
    allowToLoadMore,
    params,
    showMinSimilarity,
    useSearchSyndication,
}: ResourcesGridViewProps) => {
    const isKnownSource = isKnownResourcesSource(field?.transformers);
    const list = useResourcesPagination({
        data,
        total,
        pageSize: pageSizeArg,
        allowToLoadMore,
        maxResources: params?.maxResources,
        filterFormatData,
        isLoading,
    });
    const gridPerRow = toItemsPerRow({ itemsPerRow, spaceWidth });
    const lines = toLines(linesArg, GRID_DEFAULT_LINES);

    const renderList = (items: Resource[], inPanel: boolean) => {
        if (inPanel) {
            // the cards of the charts side panel: the themes style the grid
            // cards for a grid, not for a narrow list
            return (
                <ResourceCards
                    items={items}
                    inPanel
                    classPrefix="resources-grid"
                    openInNewTab={openInNewTab}
                    useSearchSyndication={useSearchSyndication}
                    isKnownSource={isKnownSource}
                    lines={lines}
                />
            );
        }
        const styles = createStyles(gridPerRow);
        return (
            // @ts-expect-error TS2322
            <ul className={styles.list}>
                {items.map((entry, index) => (
                    <li
                        key={`${index}-resources-grid`}
                        // stable hook for themes: the generated class names change with the width
                        data-items-per-row={gridPerRow}
                        // @ts-expect-error TS2322
                        className={styles.item}
                    >
                        {/*
                        // @ts-expect-error TS2322 */}
                        <div className={styles.content}>
                            <LodexResource
                                id={entry.id}
                                url={entry.url}
                                {...getDisplayedInfo(entry, {
                                    useSearchSyndication,
                                    isKnownSource,
                                })}
                                lines={lines}
                                openInNewTab={openInNewTab}
                                footer={
                                    hasSimilarity(entry) ? (
                                        <SimilarityDegree
                                            classPrefix="resources-grid"
                                            similarity={entry.similarity}
                                        />
                                    ) : undefined
                                }
                            />
                        </div>
                    </li>
                ))}
            </ul>
        );
    };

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
                classPrefix="resources-grid"
                isSimilarityMode={list.isSimilarityMode}
                show={showMinSimilarity}
                minSimilarity={params?.minSimilarity}
            />
            <NoSimilarResources
                classPrefix="resources-grid"
                field={field}
                isEmpty={!list.isLoading && list.data.length === 0}
                minSimilarity={params?.minSimilarity}
            />
            <ResourcesLoadMore
                mode={loadMoreMode}
                list={list}
                classPrefix="resources-grid"
                title={field?.label}
                renderList={renderList}
            />
        </div>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (_, { formatData }) => {
    if (!formatData || !formatData.items) {
        return {
            data: [],
            total: 0,
            // no formatData: the routine is (re)loading
            isLoading: !formatData,
        };
    }

    return {
        data: formatData.items,
        total: formatData.total,
    };
};

export default compose(
    // @ts-expect-error TS2345
    injectData(null, (field) => !!field, true),
    connect(mapStateToProps),
    // @ts-expect-error TS2345
)(ResourcesGridView);
