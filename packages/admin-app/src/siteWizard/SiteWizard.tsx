import { useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import {
    Box,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    LinearProgress,
    Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import type { FileObject } from 'mui-file-dropzone';
import {
    getModelTitleKey,
    isSiteGenerationActive,
    type CatalogModel,
} from '@lodex/common';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    getDatasetSource,
    type DatasetSourceTab,
} from '../upload/DatasetSourceInput';
import { DataStep } from './DataStep';
import { GenerationError } from './GenerationError';
import { ModelStep } from './ModelStep';
import { PublishStep } from './PublishStep';
import { SiteInfoStep } from './SiteInfoStep';
import { getPreselectedTheme, ThemeStep } from './ThemeStep';
import { useGetAvailableThemes } from '../configTenant/useGetAvailableThemes';
import { useDisplayableModels } from './useDisplayableModels';
import { useGenerateSite } from './useGenerateSite';
import { getUploadView } from './uploadSteps';
import {
    GENERATION_DIALOG_PAPER_PROPS,
    WIZARD_DIALOG_PAPER_PROPS,
} from './wizardDialogPaper';
import { getDisplayedSteps } from '../siteGeneration/displayedSteps';
import { SiteGenerationHeader } from '../siteGeneration/SiteGenerationHeader';
import { SiteGenerationSteps } from '../siteGeneration/SiteGenerationSteps';
import { useSiteGeneration } from '../siteGeneration/useSiteGeneration';
import {
    forgetWizardChoices,
    recallWizardChoices,
    rememberWizardChoices,
    type RememberedWizardChoices,
} from './wizardMemory';

type WizardState = {
    modelId: string;
    tab: DatasetSourceTab;
    files: FileObject[];
    url: string;
    text: string;
    siteName: string;
    siteDescription: string;
    // the theme picked by the user, empty until then
    theme: string;
    autoPublish: boolean;
    // the files of a generation that failed before a reload: to select again
    lostFileNames: string[];
};

type StepProps = {
    state: WizardState;
    onChange: (patch: Partial<WizardState>) => void;
    models: CatalogModel[];
    // the chosen model, once there is one
    model?: CatalogModel;
    // the only observer of the themes: another one would refetch a failed
    // query with its own options
    themesQuery: ReturnType<typeof useGetAvailableThemes>;
};

type WizardStep = {
    Component: ComponentType<StepProps>;
    canContinue: (state: WizardState) => boolean;
};

// the displayed error is about the model or the data: these cannot fix it
const KEYS_KEEPING_ERROR: (keyof WizardState)[] = [
    'siteName',
    'siteDescription',
    'theme',
    'autoPublish',
];

const INITIAL_STATE: WizardState = {
    modelId: '',
    tab: 'file',
    files: [],
    url: '',
    text: '',
    siteName: '',
    siteDescription: '',
    theme: '',
    autoPublish: false,
    lostFileNames: [],
};

const toRemembered = (
    { files, lostFileNames: _, ...choices }: WizardState,
    runId?: string,
): RememberedWizardChoices => ({
    ...choices,
    fileNames: files.map(({ file }) => file.name),
    runId,
});

const fromRemembered = ({
    fileNames,
    runId: _runId,
    ...choices
}: RememberedWizardChoices): WizardState => ({
    ...INITIAL_STATE,
    ...choices,
    lostFileNames: fileNames,
});

const ModelStepContent = ({ state, onChange, models }: StepProps) => (
    <ModelStep
        models={models}
        selectedId={state.modelId}
        onSelect={(modelId) =>
            onChange(
                // the catalog dialog also selects the model already selected:
                // its inputs and theme are kept
                modelId === state.modelId
                    ? { modelId }
                    : {
                          modelId,
                          // open the first import type allowed by the model
                          tab:
                              models.find((model) => model.id === modelId)
                                  ?.importTypes[0] ?? INITIAL_STATE.tab,
                          // the inputs of the previous model may not be
                          // offered anymore
                          files: INITIAL_STATE.files,
                          lostFileNames: INITIAL_STATE.lostFileNames,
                          url: INITIAL_STATE.url,
                          text: INITIAL_STATE.text,
                          // forgets the theme picked for the previous model
                          theme: INITIAL_STATE.theme,
                      },
            )
        }
    />
);

const modelStep: WizardStep = {
    Component: ModelStepContent,
    canContinue: (state) => !!state.modelId,
};

const DataStepContent = ({ state, onChange, model }: StepProps) => (
    <DataStep
        model={model}
        tabs={model?.importTypes}
        tab={state.tab}
        onTabChange={(tab) => onChange({ tab })}
        files={state.files}
        onFilesChange={(files) => onChange({ files, lostFileNames: [] })}
        lostFileNames={state.lostFileNames}
        url={state.url}
        onUrlChange={(url) => onChange({ url })}
        text={state.text}
        onTextChange={(text) => onChange({ text })}
    />
);

const dataStep: WizardStep = {
    Component: DataStepContent,
    canContinue: (state) => getDatasetSource(state) !== null,
};

const SiteInfoStepContent = ({ state, onChange }: StepProps) => (
    <SiteInfoStep
        siteName={state.siteName}
        onSiteNameChange={(siteName) => onChange({ siteName })}
        siteDescription={state.siteDescription}
        onSiteDescriptionChange={(siteDescription) =>
            onChange({ siteDescription })
        }
    />
);

const siteInfoStep: WizardStep = {
    Component: SiteInfoStepContent,
    // both fields are optional
    canContinue: () => true,
};

const ThemeStepContent = ({
    state,
    onChange,
    model,
    themesQuery,
}: StepProps) => (
    <ThemeStep
        model={model}
        themes={themesQuery.data}
        isLoading={themesQuery.isLoading}
        // a failed refetch keeps the list loaded before
        hasError={!!themesQuery.error && !themesQuery.data}
        theme={state.theme}
        onThemeChange={(theme) => onChange({ theme })}
    />
);

const themeStep: WizardStep = {
    Component: ThemeStepContent,
    // once the themes are loaded, or failed to
    canContinue: (state) => !!state.theme,
};

const PublishStepContent = ({ state, onChange }: StepProps) => (
    <PublishStep
        autoPublish={state.autoPublish}
        onAutoPublishChange={(autoPublish) => onChange({ autoPublish })}
    />
);

const publishStep: WizardStep = {
    Component: PublishStepContent,
    canContinue: () => true,
};

const STEPS: WizardStep[] = [
    modelStep,
    dataStep,
    siteInfoStep,
    themeStep,
    publishStep,
];
// a generation error is mostly about the data: show it from the data step on
const FIRST_STEP_WITH_ERROR = STEPS.indexOf(dataStep);

// dismissed: the user chose to configure the site manually (first step);
// cancelled: the user left a later step;
// handedOver: the upload is queued, the progress dialog follows the
// generation. The wizard keeps its choices, for a retry of the data import.
export type SiteWizardCloseReason = 'handedOver' | 'dismissed' | 'cancelled';

// why the progress dialog reopens the wizard after a failed data import:
// send the same data again, or change them (the loader read no line)
export type SiteWizardReopen = 'retryImport' | 'changeData';

type SiteWizardProps = {
    open: boolean;
    onClose: (reason: SiteWizardCloseReason) => void;
    // a new count for each reopen
    reopen?: { action: SiteWizardReopen; count: number };
};

export const SiteWizard = ({ open, onClose, reopen }: SiteWizardProps) => {
    const { translate } = useTranslate();
    const models = useDisplayableModels();
    const {
        generate,
        isGenerating,
        uploadProgress,
        canCancel,
        isCancelling,
        cancelImport,
        error,
        clearError,
    } = useGenerateSite();
    // fetched once opened, before the theme step that needs it: the host
    // keeps the wizard mounted while closed
    const themesQuery = useGetAvailableThemes({
        enabled: open,
        // the step falls back to a theme without the list: no need to wait
        retry: false,
    });
    const [index, setIndex] = useState(0);
    const [userState, setState] = useState<WizardState>(INITIAL_STATE);
    const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
    const [isStopConfirmOpen, setIsStopConfirmOpen] = useState(false);
    // handed over to the progress dialog: a fade out would show the last
    // step again (the upload is over) above the progress dialog
    const [isHandedOver, setIsHandedOver] = useState(false);
    const isSubmittingRef = useRef(false);

    const step = STEPS[index];
    const isLastStep = index === STEPS.length - 1;
    const { Component } = step;
    const model = models.find(({ id }) => id === userState.modelId);
    const state = {
        ...userState,
        theme:
            userState.theme ||
            (themesQuery.isLoading
                ? ''
                : getPreselectedTheme(model, themesQuery.data)),
    };

    const uploadView = model ? getUploadView(model, state) : undefined;
    const uploadSteps = uploadView ? getDisplayedSteps(uploadView) : [];
    // the upload is shown as the progress dialog that follows it
    const isUploadShown = isGenerating && !!model;
    // The server pushes the generation before the upload request ends: the
    // progress dialog then opens, and the wizard leaves in the same render.
    // Left open until the request ends, both backdrops would stack and
    // darken the page for a moment.
    const { generation } = useSiteGeneration();
    const isTakenOver =
        isGenerating && isSiteGenerationActive(generation?.status);
    // the upload ended (queued, failed or cancelled): nothing to stop
    const isStopConfirmShown = isStopConfirmOpen && canCancel;

    const handleStop = () => {
        setIsStopConfirmOpen(false);
        cancelImport();
    };

    const handleChange = (patch: Partial<WizardState>) => {
        if (
            (Object.keys(patch) as (keyof WizardState)[]).some(
                (key) => !KEYS_KEEPING_ERROR.includes(key),
            )
        ) {
            clearError();
        }
        setState((current) => ({ ...current, ...patch }));
    };

    const close = (reason: SiteWizardCloseReason) => {
        if (reason !== 'handedOver') {
            setIndex(0);
            setState(INITIAL_STATE);
            forgetWizardChoices();
        }
        setIsCancelConfirmOpen(false);
        setIsHandedOver(reason === 'handedOver');
        // the dialog stays open while an error is displayed
        clearError();
        onClose(reason);
    };

    // from the given state: a reopen restores it in the same render
    const handleGenerate = async (fromState = state) => {
        const fromModel = models.find(({ id }) => id === fromState.modelId);
        const source = getDatasetSource(fromState);
        if (isSubmittingRef.current || !fromModel || !source) {
            return;
        }
        isSubmittingRef.current = true;
        // a confirmation left open by the previous upload must not show
        // again over this one
        setIsStopConfirmOpen(false);
        try {
            const runId = await generate(fromModel, source, {
                siteName: fromState.siteName,
                siteDescription: fromState.siteDescription,
                theme: fromState.theme,
                autoPublish: fromState.autoPublish,
            });
            rememberWizardChoices(toRemembered(fromState, runId));
            close('handedOver');
        } catch {
            // the error is displayed from useGenerateSite
        } finally {
            isSubmittingRef.current = false;
        }
    };

    const handleReopen = (action: SiteWizardReopen) => {
        // a reload (or a page outside the data screens) emptied the wizard:
        // the choices come back from the tab, only those of the generation
        // that failed (one stopped elsewhere leaves its choices behind)
        const remembered = userState.modelId ? null : recallWizardChoices();
        const recalled =
            remembered?.runId && remembered.runId === generation?.runId
                ? remembered
                : null;
        const fromState = recalled ? fromRemembered(recalled) : state;
        // nothing to send again nor change (a model gone from the catalog):
        // the wizard starts over, without the choices of that model
        if (!models.some(({ id }) => id === fromState.modelId)) {
            return;
        }
        if (recalled) {
            setState(fromState);
        }
        // also under a retry: a failed one shows its error and the data there
        setIndex(STEPS.indexOf(dataStep));
        // the files are lost with the reload: they must be selected again
        if (action === 'retryImport' && getDatasetSource(fromState)) {
            handleGenerate(fromState);
        }
    };

    // before the paint: a retry shows the upload at once, where the progress
    // dialog was, and not the last step
    const handleReopenRef = useRef(handleReopen);
    handleReopenRef.current = handleReopen;
    const reopenAction = reopen?.action;
    const reopenCount = reopen?.count;
    // after a reload the catalog waits for the loaders: the reopen waits too,
    // and runs once
    const hasModels = models.length > 0;
    const handledReopenCount = useRef<number>();
    useLayoutEffect(() => {
        if (
            !reopenAction ||
            !hasModels ||
            handledReopenCount.current === reopenCount
        ) {
            return;
        }
        handledReopenCount.current = reopenCount;
        handleReopenRef.current(reopenAction);
    }, [reopenAction, reopenCount, hasModels]);

    const handleNext = () => {
        if (isLastStep) {
            handleGenerate();
            return;
        }
        setIndex(index + 1);
    };

    return (
        <Dialog
            // the host keeps it open until it is closed
            open={open && !isTakenOver}
            fullWidth
            maxWidth="md"
            // only the cancel buttons close it, after a confirmation
            disableEscapeKeyDown
            transitionDuration={
                isHandedOver || isTakenOver
                    ? // a reopen takes over from the progress dialog
                      { exit: 0, enter: reopen ? 0 : undefined }
                    : undefined
            }
            PaperProps={
                isUploadShown
                    ? GENERATION_DIALOG_PAPER_PROPS
                    : WIZARD_DIALOG_PAPER_PROPS
            }
        >
            {isUploadShown ? (
                <SiteGenerationHeader />
            ) : (
                <DialogTitle
                    component="div"
                    display="flex"
                    justifyContent="space-between"
                    alignItems="flex-start"
                    gap={4}
                    sx={{ p: 0, mb: 2 }}
                >
                    {/* the same header on every step */}
                    <Box>
                        {/* same heading style as AnnotationHeader */}
                        <Typography
                            variant="h1"
                            fontSize={24}
                            fontWeight={700}
                            color="text.primary"
                        >
                            {translate('site_wizard_title')}
                        </Typography>
                        <Box
                            display="flex"
                            flexWrap="wrap"
                            alignItems="center"
                            columnGap={1.5}
                        >
                            <Typography color="text.secondary">
                                {translate('site_wizard_subtitle')}
                            </Typography>
                            {/* the chosen model, once past its step */}
                            {model && index > 0 && (
                                <Chip
                                    size="small"
                                    color="primary"
                                    variant="outlined"
                                    label={translate(
                                        getModelTitleKey(model.id),
                                    )}
                                />
                            )}
                        </Box>
                    </Box>
                    <Box
                        display="flex"
                        flexDirection="column"
                        alignItems="flex-end"
                        gap={1}
                        pt={1}
                        flexShrink={0}
                    >
                        <LinearProgress
                            variant="determinate"
                            value={((index + 1) / STEPS.length) * 100}
                            sx={{ width: 240, height: 8, borderRadius: 4 }}
                        />
                        <Typography variant="body1">
                            {`${index + 1}/${STEPS.length}`}
                        </Typography>
                    </Box>
                </DialogTitle>
            )}
            {/* room for the halo of the running step, which the content clips */}
            <DialogContent sx={{ px: 1.5, mx: -1.5 }}>
                {isUploadShown ? (
                    <SiteGenerationSteps
                        steps={uploadSteps}
                        appear
                        view={uploadView}
                        uploadProgress={uploadProgress}
                    />
                ) : (
                    <>
                        {error && index >= FIRST_STEP_WITH_ERROR && (
                            <GenerationError error={error} />
                        )}
                        <Component
                            state={state}
                            onChange={handleChange}
                            models={models}
                            model={model}
                            themesQuery={themesQuery}
                        />
                    </>
                )}
            </DialogContent>
            {isUploadShown ? (
                <DialogActions sx={{ px: 0, pb: 0 }}>
                    {canCancel && (
                        <Button
                            variant="outlined"
                            color="inherit"
                            onClick={() => setIsStopConfirmOpen(true)}
                            // the cancel waits for the server (5 s at most)
                            disabled={isCancelling}
                        >
                            {translate(
                                isCancelling
                                    ? 'site_wizard_cancelling'
                                    : 'site_generation_stop',
                            )}
                        </Button>
                    )}
                </DialogActions>
            ) : (
                <DialogActions
                    sx={{ justifyContent: 'space-between', px: 0, pb: 0 }}
                >
                    <Box>
                        {index > 0 && (
                            <Button
                                variant="outlined"
                                color="inherit"
                                startIcon={<ArrowBackIcon />}
                                onClick={() => setIndex(index - 1)}
                                disabled={isGenerating}
                            >
                                {translate('site_wizard_previous')}
                            </Button>
                        )}
                    </Box>
                    <Box display="flex" gap={1}>
                        <Button
                            variant="outlined"
                            color="inherit"
                            onClick={() =>
                                // nothing chosen yet: nothing to lose
                                userState.modelId
                                    ? setIsCancelConfirmOpen(true)
                                    : close('dismissed')
                            }
                            disabled={isGenerating}
                        >
                            {translate(
                                index === 0
                                    ? 'site_wizard_manual'
                                    : 'site_wizard_cancel',
                            )}
                        </Button>
                        <Button
                            variant="contained"
                            color="primary"
                            endIcon={
                                isLastStep ? undefined : <ArrowForwardIcon />
                            }
                            onClick={handleNext}
                            disabled={!step.canContinue(state) || isGenerating}
                        >
                            {translate(
                                isLastStep
                                    ? 'site_wizard_generate'
                                    : 'site_wizard_next',
                            )}
                        </Button>
                    </Box>
                </DialogActions>
            )}
            <ConfirmPopup
                isOpen={isStopConfirmShown}
                title={translate('site_generation_stop_title')}
                description={translate('site_generation_stop_description')}
                cancelLabel={translate('cancel')}
                confirmLabel={translate('confirm')}
                onCancel={() => setIsStopConfirmOpen(false)}
                onConfirm={handleStop}
            />
            <ConfirmPopup
                isOpen={isCancelConfirmOpen}
                title={translate('site_wizard_cancel_title')}
                description={translate('site_wizard_cancel_description')}
                cancelLabel={translate('cancel')}
                confirmLabel={translate('confirm')}
                onCancel={() => setIsCancelConfirmOpen(false)}
                onConfirm={() => close(index === 0 ? 'dismissed' : 'cancelled')}
            />
        </Dialog>
    );
};
