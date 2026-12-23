import { Helmet } from 'react-helmet';
import { useSelector } from 'react-redux';

import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import getTitle from '@lodex/frontend-common/utils/getTitle';
import Search from './Search';

export const SearchPage = ({ tenant }: { tenant?: string }) => {
    const hasFacetFields = useSelector(fromFields.hasFacetFields);

    return (
        <>
            <Helmet>
                <title>{getTitle(tenant, 'Search')}</title>
            </Helmet>
            <Search className="search" withFacets={hasFacetFields} />
        </>
    );
};
