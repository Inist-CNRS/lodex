import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { useHistory } from 'react-router-dom';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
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
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { loadEnrichments } from '../enrichment';
import { loadParsingResult } from '../parsing';
import { loadPrecomputed } from '../precomputed';
import { loadPublication } from '../publication';
import { loadSubresources } from '../subresource';
import { getErrorDetail } from '../commons/getErrorDetail';
import { getPublishedSiteUrl } from '../Appbar/GoToPublicationButton';
import { getDisplayedSteps } from './displayedSteps';
import { Fireworks } from './Fireworks';
import { SiteGenerationHeader } from './SiteGenerationHeader';
import { SiteGenerationSteps } from './SiteGenerationSteps';
import {
    SITE_GENERATION_QUERY_KEY,
    useSiteGeneration,
    useSiteGenerationPush,
} from './useSiteGeneration';
import { SITE_MODEL_QUERY_KEY } from '../upload/useSiteModel';
import { GENERATION_DIALOG_PAPER_PROPS } from '../siteWizard/wizardDialogPaper';
import { getSiteWizardReopenSearch } from '../siteWizard/SiteWizardHost';
import { forgetWizardChoices } from '../siteWizard/wizardMemory';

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

type SiteGenerationDialogProps = {
    // the popup of a generated site is closed, on a published site or not
    onSuccessClose?: () => void;
};

export const SiteGenerationDialog = ({
    onSuccessClose,
}: SiteGenerationDialogProps) => {
    const { translate } = useTranslate();
    const dispatch = useDispatch();
    const history = useHistory();
    const queryClient = useQueryClient();
    const {
        generation: liveGeneration,
        relaunch,
        stop,
        isActing,
        isStopping,
    } = useSiteGeneration();
    // a retried data import is stopped (pushed at once) long before the
    // relaunch answers: the dialog stays as it was until the wizard takes
    // over, instead of showing the page for a while
    const [retriedGeneration, setRetriedGeneration] =
        useState<SiteGenerationView>();
    const generation = retriedGeneration ?? liveGeneration;
    const importProgress = useSiteGenerationPush();
    const [isStopConfirmOpen, setIsStopConfirmOpen] = useState(false);
    const previousStatus = useRef(generation?.status);

    const status = generation?.status;
    const isOpen = isSiteGenerationActive(status);
    // a generation of the wizard seen running stays on screen once done, to
    // tell so: one already done when the admin opens does not come back.
    // Set while rendering: an effect would close the dialog for a frame.
    // A data add closes at once: nothing new to tell.
    const [wasSeenRunning, setWasSeenRunning] = useState(false);
    const staysOnceDone = status === 'done' && generation?.kind !== 'addData';
    if (isOpen !== wasSeenRunning && (isOpen || !staysOnceDone)) {
        setWasSeenRunning(isOpen);
    }
    const isSuccess = wasSeenRunning && staysOnceDone;
    useEffect(() => {
        if (!isOpen) {
            setIsStopConfirmOpen(false);
        }
    }, [isOpen]);
    useEffect(() => {
        const previous = previousStatus.current;
        previousStatus.current = status;
        const hasEnded = status === 'done' || status === 'stopped';
        if (!hasEnded || !isSiteGenerationActive(previous)) {
            return;
        }
        // the generation changed the whole instance (a stopped one keeps
        // what its finished steps did)
        dispatch(loadField());
        dispatch(loadPublication());
        dispatch(loadSubresources());
        dispatch(loadEnrichments());
        dispatch(loadPrecomputed());
        dispatch(loadParsingResult());
        // the model import changes the site name, description and theme
        queryClient.resetQueries({ queryKey: ['get-config-tenant'] });
        // the wizard writes the memory of the site model
        queryClient.resetQueries({ queryKey: SITE_MODEL_QUERY_KEY });
        // the data were imported: nothing to send again. A stopped one keeps
        // them: a relaunched data import stops it, the wizard takes over.
        if (status === 'done') {
            forgetWizardChoices();
        }
        if (status === 'done' && generation?.themeNotFound) {
            toast(
                translate('site_wizard_theme_not_found', {
                    theme: generation.themeNotFound,
                }),
                { type: 'warning' },
            );
        }
    }, [status, generation?.themeNotFound, dispatch, translate, queryClient]);

    if (!generation || !(isOpen || isSuccess)) {
        return null;
    }

    const steps = getDisplayedSteps(generation);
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
                      pathname: '/data/existing',
                      search: getSiteWizardReopenSearch(
                          isDataError ? 'changeData' : 'retryImport',
                      ),
                  };
        if (isDataRetry) {
            setRetriedGeneration(generation);
        }
        const isRelaunched = await run(relaunch);
        // a relaunch can fail once the generation is stopped (the failed
        // import not removed): the wizard still takes over, from the
        // generation refetched once the relaunch settled
        const latest = queryClient.getQueryData<{
            generation: SiteGenerationView | null;
        }>([...SITE_GENERATION_QUERY_KEY, true])?.generation;
        const isStopped =
            latest?.status === 'stopped' && latest.runId === generation.runId;
        if (isDataRetry && (isRelaunched || isStopped)) {
            history.push(retryTarget);
        }
        // in the same render as the wizard that takes over
        setRetriedGeneration(undefined);
    };

    const isPublished = generation.publication?.state === 'done';
    const handleSuccessClose = () => {
        setWasSeenRunning(false);
        onSuccessClose?.();
    };

    const handleStop = async () => {
        if (await run(stop)) {
            forgetWizardChoices();
        }
        setIsStopConfirmOpen(false);
    };

    return (
        <Dialog
            open
            fullWidth
            maxWidth="md"
            disableEscapeKeyDown
            aria-labelledby="site-generation-title"
            // it takes over from the upload dialog, which shows the same
            // content at the same place: a fade in would flash
            transitionDuration={{ enter: 0 }}
            PaperProps={GENERATION_DIALOG_PAPER_PROPS}
        >
            {isSuccess ? (
                <SiteGenerationHeader
                    title={
                        isPublished
                            ? 'site_generation_done_title'
                            : 'site_generation_configured_title'
                    }
                    subtitle={
                        isPublished
                            ? 'site_generation_done_subtitle'
                            : 'site_generation_configured_subtitle'
                    }
                />
            ) : (
                <SiteGenerationHeader />
            )}
            {/* room for the halo of the running step, which the content clips */}
            <DialogContent sx={{ px: 1.5, mx: -1.5 }}>
                <SiteGenerationSteps
                    steps={steps}
                    view={generation}
                    importProgress={importProgress}
                    onRetry={handleRetry}
                    retryLabel={
                        isDataError
                            ? 'site_generation_change_data'
                            : 'site_generation_retry'
                    }
                    retryDisabled={isActing || isGenerationStopping}
                />
                {isSuccess && (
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
            <DialogActions sx={{ px: 0, pb: 0 }}>
                {isSuccess ? (
                    <>
                        <Button color="inherit" onClick={handleSuccessClose}>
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
                                onClick={handleSuccessClose}
                            >
                                {translate('site_generation_view_site')}
                            </Button>
                        )}
                    </>
                ) : (
                    <Button
                        color="inherit"
                        onClick={() => setIsStopConfirmOpen(true)}
                        disabled={isActing || isGenerationStopping}
                    >
                        {translate('site_generation_stop')}
                    </Button>
                )}
            </DialogActions>
            {isSuccess && <Fireworks />}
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
        </Dialog>
    );
};
