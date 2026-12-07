import memoize from 'lodash/memoize';
import { isLocalURL, getResourceUri } from '@lodex/common';

import ExpandableResourceCard, {
    ellipsis,
    expandedSx,
} from '../../utils/components/ExpandableResourceCard';
import {
    ResourceDetails,
    ResourceSubtitle,
} from '../../utils/components/ResourceDetails';
import stylesToClassname from '../../../utils/stylesToClassName';
import { SimilarityDegree } from './SimilarityParts';
import { hasSimilarity } from './useResourcesPagination';
import { getDisplayedInfo } from './displayedInfo';
import type { Resource } from './types';

const createStyles = memoize(
    (classPrefix: string): Record<string, string> =>
        stylesToClassname(
            {
                list: {
                    margin: '0',
                    padding: '0',
                    listStyle: 'none',
                },
            },
            classPrefix,
        ),
);

interface ResourceCardsProps {
    items: Resource[];
    // inPanel: the list is drawn in the side panel
    inPanel: boolean;
    classPrefix: string;
    openInNewTab: boolean;
    useSearchSyndication?: boolean;
    isKnownSource: boolean;
}

// The expandable cards of the charts side panel: the cards of the resources
// accordion, and of the side panel of every resources format.
export const ResourceCards = ({
    items,
    inPanel,
    classPrefix,
    openInNewTab,
    useSearchSyndication,
    isKnownSource,
}: ResourceCardsProps) => {
    // a class of its own for the panel list: a theme styling the list of a
    // format (.resources-grid-list) leaves the panel alone
    const styles = createStyles(inPanel ? `${classPrefix}-panel` : classPrefix);
    return (
        <ul className={styles.list}>
            {items.map((entry, index) => {
                const { id, url } = entry;
                if (!id) {
                    return null;
                }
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
                                    classPrefix={classPrefix}
                                    subtitle={subtitle}
                                />
                            }
                            afterDescription={(expanded) => (
                                <>
                                    <ResourceDetails
                                        classPrefix={classPrefix}
                                        detail1={detail1}
                                        detail2={detail2}
                                        detailSx={
                                            expanded ? expandedSx : ellipsis
                                        }
                                    />
                                    {hasSimilarity(entry) && (
                                        <SimilarityDegree
                                            classPrefix={classPrefix}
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
};
