import { compose, lifecycle } from 'recompose';
import { connect } from 'react-redux';

import ParsingResult from '../parsing/ParsingResult';
import { fromParsing, fromPublication, fromUpload } from '../selectors';
import { UploadPage } from '../upload/UploadPage';
import { preLoadLoaders } from '../loader';
import withInitialData from '../withInitialData';
import { Box, Grid, Tab, Tabs } from '@mui/material';
import { useContext, useEffect, useMemo } from 'react';
import {
    Redirect,
    Route,
    Switch,
    useHistory,
    useLocation,
    useRouteMatch,
} from 'react-router';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { PreComputationSelector } from './PreComputationSelector';
import { useFetchPrecomputations } from './useFetchPrecomputations';
import { SiteWizardContext } from '../siteWizard/SiteWizardContext';
import { ImportInProgress } from './ImportInProgress';
import { PrecomputationPicker } from './PrecomputationPicker';
import { TaskStatus } from '@lodex/common';

const styles = {
    // fills the height left in the page body: the grid takes what the tabs
    // leave, its footer at the bottom of the window
    page: {
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        paddingBottom: 2,
    },
};

interface DataRouteComponentProps {
    canUploadFile: boolean;
    isUploading: boolean;
    hasPublishedDataset: boolean;
}

export const DataRouteComponent = ({
    canUploadFile,
    isUploading,
}: DataRouteComponentProps) => {
    const { translate } = useTranslate();
    const { pathname, search } = useLocation();

    const { openWizard } = useContext(SiteWizardContext);

    const { path } = useRouteMatch();
    const history = useHistory();

    const { isPrecomputationsLoading, precomputations, precomputationsError } =
        useFetchPrecomputations();

    const tab = useMemo(() => {
        const activePath: string = pathname.split('/').pop() as string;
        return ['dataset', 'precomputation'].includes(activePath)
            ? activePath
            : 'dataset';
    }, [pathname]);

    const chosenPrecomputation = useMemo(
        () => new URLSearchParams(search).get('precomputation'),
        [search],
    );
    // on its tab, a single precomputation is shown without choosing it, once
    // finished: the others have no result to show yet
    const [onlyPrecomputation] = precomputations;
    const implicitPrecomputation =
        tab === 'precomputation' &&
        precomputations.length === 1 &&
        onlyPrecomputation.status === TaskStatus.FINISHED
            ? onlyPrecomputation.id
            : null;
    const selectedPrecomputation =
        chosenPrecomputation ?? implicitPrecomputation;
    // only a finished precomputation has results to show: without one, the
    // tab invites a click that leads nowhere
    const hasNoPrecomputation =
        isPrecomputationsLoading ||
        !!precomputationsError ||
        !precomputations?.some(({ status }) => status === TaskStatus.FINISHED);

    const precomputationLocation = (precomputationId: string) => {
        const params = new URLSearchParams(search);
        params.set('precomputation', precomputationId);
        return `${path}/precomputation?${params}`;
    };

    // the implicit choice goes to the URL, as a chosen one: a precomputation
    // added later does not take its results away
    useEffect(() => {
        if (!chosenPrecomputation && implicitPrecomputation) {
            history.replace(precomputationLocation(implicitPrecomputation));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chosenPrecomputation, implicitPrecomputation]);

    // Choosing a precomputation shows it: the selector also works from the
    // dataset tab, so nothing is loaded before the admin has chosen.
    const setSelectedPrecomputation = (precomputationId: string) => {
        const isShown = tab === 'precomputation' && !!selectedPrecomputation;
        if (isShown && precomputationId === selectedPrecomputation) return;
        const location = precomputationLocation(precomputationId);
        // from the dataset tab or the list of precomputations, Back must
        // return to it; from a shown one, to where the admin came from
        if (isShown) {
            history.replace(location);
        } else {
            history.push(location);
        }
    };

    const switchTab = (newTab: string) => {
        if (newTab === tab) return;
        history.push(
            `${pathname.split('/').slice(0, -1).join('/')}/${newTab}${search}`,
        );
    };

    if (canUploadFile && isUploading) {
        // No data yet but an import is running: don't show the upload form again
        return <ImportInProgress />;
    }

    if (canUploadFile) {
        return (
            <UploadPage isFirstFile={canUploadFile} onOpenWizard={openWizard} />
        );
    }

    if (!pathname.endsWith('dataset') && !pathname.endsWith('precomputation')) {
        return <Redirect to={`${pathname}/dataset${search}`} />;
    }

    return (
        <Box sx={styles.page}>
            <Tabs
                value={tab}
                onChange={(_, newValue) => switchTab(newValue)}
                variant="fullWidth"
            >
                <Tab label={translate('dataset')} value="dataset" />
                <Tab
                    disabled={hasNoPrecomputation}
                    label={
                        <Grid container justifyContent="center">
                            <Grid item xs={6} alignContent="center">
                                {translate('precomputed_data')}
                            </Grid>
                            {/* a click in the selector must not also reach the
                                tab: it would navigate without the selection */}
                            <Grid
                                item
                                xs={6}
                                onClick={(event) => event.stopPropagation()}
                            >
                                <PreComputationSelector
                                    // greyed with its tab
                                    disabled={hasNoPrecomputation}
                                    value={selectedPrecomputation}
                                    onChange={setSelectedPrecomputation}
                                    data={precomputations || []}
                                    isLoading={isPrecomputationsLoading}
                                    error={!!precomputationsError}
                                />
                            </Grid>
                        </Grid>
                    }
                    value="precomputation"
                />
            </Tabs>
            <Switch>
                <Route
                    path={`${path}/dataset`}
                    exact
                    component={ParsingResult}
                />
                <Route
                    path={`${path}/precomputation`}
                    exact
                    render={() =>
                        selectedPrecomputation ? (
                            <ParsingResult
                                key={selectedPrecomputation}
                                precomputedId={selectedPrecomputation}
                            />
                        ) : (
                            <PrecomputationPicker
                                isLoading={isPrecomputationsLoading}
                                precomputations={precomputations}
                                onSelect={setSelectedPrecomputation}
                            />
                        )
                    }
                />
            </Switch>
        </Box>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    canUploadFile: fromParsing.canUpload(state),
    isUploading: fromUpload.isUploadPending(state),
    hasPublishedDataset: fromPublication.hasPublishedDataset(state),
});

const mapDispatchToProps = {
    preLoadLoaders,
};

export const DataRoute = compose(
    withInitialData,
    connect(mapStateToProps, mapDispatchToProps),
    lifecycle({
        componentWillMount() {
            // @ts-expect-error TS2571
            this.props.preLoadLoaders();
        },
    }),
    // @ts-expect-error TS2345
)(DataRouteComponent);
