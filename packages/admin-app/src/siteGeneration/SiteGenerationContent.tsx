import { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    DialogActions,
    DialogContent,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import {
    isSiteGenerationActive,
    toast,
    type SiteGenerationView,
} from '@lodex/common';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { getErrorDetail } from '../commons/getErrorDetail';
import { getPublishedSiteUrl } from '../Appbar/GoToPublicationButton';
import {
    getSiteWizardReopenSearch,
    SITE_WIZARD_PATH,
} from '../siteWizard/paths';
import { forgetWizardChoices } from '../siteWizard/wizardMemory';
import { getDisplayedSteps, getStepsProgress } from './displayedSteps';
import { Fireworks } from './Fireworks';
import { SiteGenerationHeader } from './SiteGenerationHeader';
import { SiteGenerationSteps } from './SiteGenerationSteps';
import {
    AiSearchFailureAlert,
    SiteGenerationSuccess,
} from './SiteGenerationSuccess';
import {
    useImportProgress,
    useJobProgress,
    useSiteGeneration,
} from './useSiteGeneration';

const SUPPORT_EMAIL = 'support-lodex@listes.istex.fr';

// the import errors that the same data would meet again: the data (or the
// loader) must change. The others (source unavailable, timeout…) may pass.
const DATA_ERRORS = [
    'import_error_no_line',
    'import_error_invalid_query',
    'import_error_source_not_found',
    'import_error_invalid_format',
    'import_error_loader',
];

// turns the support email of a translated text into a mailto link
const WithEmailLink = ({ text }: { text: string }) => {
    const [before, ...rest] = text.split(SUPPORT_EMAIL);
    return (
        <>
            {before}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            {rest.join(SUPPORT_EMAIL)}
        </>
    );
};

type SiteGenerationContentProps = {
    generation: SiteGenerationView;
    // the generation of the wizard is done, seen running
    isSuccess: boolean;
    onSuccessClose: () => void;
    // keeps the given generation on screen (none: the live one again)
    onHold: (generation?: SiteGenerationView) => void;
    // the page of the wizard: framed steps and a progress bar
    isPage?: boolean;
};

// the progress of a generation, its success, its stop and its retries: in
// the popup of a data add, or in the page of the wizard
export const SiteGenerationContent = ({
    generation,
    isSuccess,
    onSuccessClose,
    onHold,
    isPage = false,
}: SiteGenerationContentProps) => {
    const { translate } = useTranslate();
    const history = useHistory();
    const { relaunch, stop, isActing, isStopping } = useSiteGeneration();
    const importProgress = useImportProgress();
    const jobProgress = useJobProgress();
    const [isStopConfirmOpen, setIsStopConfirmOpen] = useState(false);
    const status = generation.status;
    const isOpen = isSiteGenerationActive(status);
    useEffect(() => {
        if (!isOpen) {
            setIsStopConfirmOpen(false);
        }
    }, [isOpen]);

    const steps = getDisplayedSteps(generation);
    const progress = isPage ? getStepsProgress(steps) : undefined;
    const isGenerationStopping = status === 'stopping';
    // only the publication failed: nothing for the support
    const hasPublicationError = generation.publication?.state === 'error';
    const hasStepError = status === 'error' && !hasPublicationError;
    const stopDescription =
        status === 'publishing'
            ? 'site_generation_stop_publication_description'
            : hasPublicationError
              ? 'site_generation_stop_failed_publication_description'
              : 'site_generation_stop_description';

    const run = async (action: () => Promise<void>) => {
        try {
            await action();
            return true;
        } catch (error) {
            toast(
                translate('site_generation_action_error', {
                    // the API answers with a translation key (e.g. a 409)
                    error: translate(getErrorDetail(error)),
                }),
                { type: 'error' },
            );
            return false;
        }
    };

    const isDataRetry = generation.phase === 'data';
    const isDataError =
        isDataRetry &&
        generation.kind !== 'addData' &&
        DATA_ERRORS.includes(generation.message ?? '');
    const handleRetry = async () => {
        // a failed data import of the wizard leaves the instance empty: the
        // wizard, which kept the data, sends them anew in its place, or
        // opens on its data step to change them. A failed data add keeps the
        // dataset: back to the data add page
        const retryTarget =
            generation.kind === 'addData'
                ? { pathname: '/data/add' }
                : {
                      pathname: SITE_WIZARD_PATH,
                      search: getSiteWizardReopenSearch(
                          isDataError ? 'changeData' : 'retryImport',
                      ),
                  };
        if (isDataRetry) {
            onHold(generation);
        }
        const isRelaunched = await run(relaunch);
        // a failed relaunch may leave rows of the failed import: no wizard
        // import on top of them
        if (isRelaunched && isDataRetry) {
            history.push(retryTarget);
        }
        // in the same render as the view that takes over
        onHold(undefined);
    };

    const isPublished = generation.publication?.state === 'done';
    const isDataAdd = generation.kind === 'addData';

    const handleStop = async () => {
        if (await run(stop)) {
            forgetWizardChoices();
        }
        setIsStopConfirmOpen(false);
    };

    if (isPage && isSuccess) {
        return (
            <SiteGenerationSuccess
                isPublished={isPublished}
                kind={generation.kind}
                aiSearchFailure={generation.aiSearchFailure}
                onClose={onSuccessClose}
            />
        );
    }

    return (
        <>
            {isSuccess ? (
                <SiteGenerationHeader
                    title={
                        isDataAdd
                            ? 'site_generation_data_added_title'
                            : isPublished
                              ? 'site_generation_done_title'
                              : 'site_generation_configured_title'
                    }
                    subtitle={
                        isDataAdd
                            ? 'site_generation_data_added_subtitle'
                            : isPublished
                              ? 'site_generation_done_subtitle'
                              : 'site_generation_configured_subtitle'
                    }
                    progress={progress}
                />
            ) : (
                <SiteGenerationHeader progress={progress} />
            )}
            {/* room for the halo of the running step, which the content clips */}
            <DialogContent sx={{ px: 1.5, mx: -1.5 }}>
                <SiteGenerationSteps
                    steps={steps}
                    view={generation}
                    importProgress={importProgress}
                    jobProgress={jobProgress}
                    onRetry={handleRetry}
                    retryLabel={
                        isDataError
                            ? 'site_generation_change_data'
                            : 'site_generation_retry'
                    }
                    retryDisabled={isActing || isGenerationStopping}
                    cards={isPage}
                />
                {isSuccess && !isDataAdd && (
                    <Alert
                        severity="success"
                        icon={
                            isPublished ? (
                                <VisibilityIcon fontSize="inherit" />
                            ) : undefined
                        }
                        sx={{ mt: 3 }}
                    >
                        {translate(
                            isPublished
                                ? 'site_generation_done_hint'
                                : 'site_generation_configured_hint',
                        )}
                    </Alert>
                )}
                {isSuccess && generation.aiSearchFailure && (
                    <AiSearchFailureAlert
                        kind={generation.kind}
                        failure={generation.aiSearchFailure}
                        sx={{ mt: 2 }}
                    />
                )}
                {isGenerationStopping && (
                    <Box
                        role="status"
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            mt: 3,
                        }}
                    >
                        <CircularProgress size={20} />
                        {translate('site_generation_stopping')}
                    </Box>
                )}
            </DialogContent>
            <DialogActions
                sx={{
                    px: 0,
                    pb: 0,
                    ...(isPage &&
                        !isSuccess && { justifyContent: 'flex-start' }),
                }}
            >
                {isSuccess ? (
                    <>
                        <Button color="inherit" onClick={onSuccessClose}>
                            {translate('close')}
                        </Button>
                        {isPublished && (
                            <Button
                                component="a"
                                href={getPublishedSiteUrl()}
                                // the admin stays open behind the site
                                target="_blank"
                                rel="noopener"
                                variant="contained"
                                onClick={onSuccessClose}
                            >
                                {translate('site_generation_view_site')}
                            </Button>
                        )}
                    </>
                ) : (
                    <Button
                        color={isPage ? 'primary' : 'inherit'}
                        variant={isPage ? 'outlined' : 'text'}
                        sx={isPage ? { minHeight: 44 } : undefined}
                        onClick={() => setIsStopConfirmOpen(true)}
                        disabled={isActing || isGenerationStopping}
                    >
                        {translate('site_generation_stop')}
                    </Button>
                )}
            </DialogActions>
            {isSuccess && !isDataAdd && <Fireworks />}
            <ConfirmPopup
                isOpen={isStopConfirmOpen}
                title={translate('site_generation_stop_title')}
                description={
                    <>
                        {translate(stopDescription)}
                        {hasStepError && (
                            // on its own line: one line was too wide
                            <Box sx={{ mt: 1 }}>
                                <WithEmailLink
                                    text={translate(
                                        'site_generation_stop_support',
                                        { email: SUPPORT_EMAIL },
                                    )}
                                />
                            </Box>
                        )}
                        {isStopping && (
                            <Box
                                role="status"
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1,
                                    mt: 2,
                                }}
                            >
                                <CircularProgress size={20} />
                                {translate('site_generation_stopping')}
                            </Box>
                        )}
                    </>
                }
                cancelLabel={translate('cancel')}
                confirmLabel={translate('confirm')}
                isLoading={isActing}
                // the backdrop must not hide the popup while it stops
                onCancel={() => !isStopping && setIsStopConfirmOpen(false)}
                onConfirm={handleStop}
            />
        </>
    );
};
