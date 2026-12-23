import { compose, lifecycle } from 'recompose';
import { connect } from 'react-redux';

import ParsingResult from '../parsing/ParsingResult';
import { fromParsing, fromPublication, fromUpload } from '../selectors';
import { UploadPage } from '../upload/UploadPage';
import { preLoadLoaders } from '../loader';
import withInitialData from '../withInitialData';
import { Alert, Box, Button } from '@mui/material';
import { useContext, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
    Redirect,
    Route,
    Switch,
    useHistory,
    useLocation,
    useRouteMatch,
} from 'react-router';
import TuneIcon from '@mui/icons-material/Tune';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useFetchPrecomputations } from './useFetchPrecomputations';
import { SiteWizardContext } from '../siteWizard/SiteWizardContext';
import { ImportInProgress } from './ImportInProgress';
import { PrecomputationPicker } from './PrecomputationPicker';
import { TaskStatus } from '@lodex/common';

const styles = {
    // fills the height left in the page body: the grid takes what the title
    // leaves, its footer at the bottom of the window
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

    const { isPrecomputationsLoading, precomputations } =
        useFetchPrecomputations();

    const isPrecomputationShown = pathname.endsWith('/precomputation');

    const chosenPrecomputation = useMemo(
        () => new URLSearchParams(search).get('precomputation'),
        [search],
    );
    // on its page, a single precomputation is shown without choosing it, once
    // finished: the others have no result to show yet
    const [onlyPrecomputation] = precomputations;
    const implicitPrecomputation =
        isPrecomputationShown &&
        precomputations.length === 1 &&
        onlyPrecomputation.status === TaskStatus.FINISHED
            ? onlyPrecomputation.id
            : null;
    const selectedPrecomputation =
        chosenPrecomputation ?? implicitPrecomputation;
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

    // Back from the results returns to the list of precomputations
    const setSelectedPrecomputation = (precomputationId: string) => {
        history.push(precomputationLocation(precomputationId));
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

    const selectedName = precomputations.find(
        ({ id }) => id === selectedPrecomputation,
    )?.name;

    return (
        <Box sx={styles.page}>
            <Switch>
                <Route
                    path={`${path}/dataset`}
                    exact
                    render={() => (
                        <ParsingResult title={translate('dataset')} />
                    )}
                />
                <Route
                    path={`${path}/precomputation`}
                    exact
                    render={() =>
                        selectedPrecomputation ? (
                            <ParsingResult
                                key={selectedPrecomputation}
                                precomputedId={selectedPrecomputation}
                                // none until the precomputations are loaded
                                title={selectedName}
                                notice={
                                    selectedName && (
                                        <Alert
                                            severity="info"
                                            // neutral: the theme's info is magenta
                                            sx={{
                                                py: 0,
                                                mb: 1.25,
                                                bgcolor: 'action.hover',
                                                color: 'text.primary',
                                                '& .MuiAlert-icon': {
                                                    color: 'text.secondary',
                                                },
                                            }}
                                            action={
                                                // back to what produced these
                                                // results, not to another dataset
                                                <Button
                                                    component={Link}
                                                    to={`/data/precomputed/${selectedPrecomputation}`}
                                                    size="small"
                                                    startIcon={<TuneIcon />}
                                                >
                                                    {translate(
                                                        'precomputed_settings',
                                                    )}
                                                </Button>
                                            }
                                        >
                                            {translate(
                                                'precomputed_result_of',
                                                {
                                                    name: selectedName,
                                                },
                                            )}
                                        </Alert>
                                    )
                                }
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
