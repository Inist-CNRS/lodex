import { useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { connect, useDispatch } from 'react-redux';
import compose from 'recompose/compose';

import { SearchPaneContextProvider } from '@lodex/frontend-common/search/SearchPaneContext';
import getTitle from '@lodex/frontend-common/utils/getTitle';
import { Stack } from '@mui/material';
import { SearchResultPane } from '../search/SearchResultPane';
import { preLoadExporters } from '../export';
import { BrowseResult } from './BrowseResult';
import Graph from './Graph';

type GraphPageProps = {
    name: string;
    tenant?: string | undefined;
};

const GraphPage = ({ name, tenant }: GraphPageProps) => {
    const dispatch = useDispatch();
    useEffect(() => {
        dispatch(preLoadExporters());
    }, [dispatch]);

    return (
        <>
            <Helmet>
                <title>{getTitle(tenant, 'Resources')}</title>
            </Helmet>
            <SearchPaneContextProvider
                resultsPane={
                    <>
                        <SearchResultPane />
                        <BrowseResult />
                    </>
                }
            >
                <Stack direction="row" sx={{ width: '100%' }}>
                    <Graph className="graph-page" name={name} />
                </Stack>
            </SearchPaneContextProvider>
        </>
    );
};

const mapStateToProps = (
    _: unknown,
    {
        match: {
            params: { name },
        },
    }: { match: { params: { name: string } } },
) => ({
    name,
});

export default compose<GraphPageProps, GraphPageProps>(
    connect(mapStateToProps),
)(GraphPage);
