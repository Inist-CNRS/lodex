import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type ComponentType,
} from 'react';
import { Box, Button, Divider, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import type { FileObject } from 'mui-file-dropzone';
import {
    getModelNameKey,
    offersAiSearch,
    type CatalogModel,
} from '@lodex/common';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    getDatasetSource,
    getModelAcceptedFiles,
    type DatasetSourceTab,
} from '../upload/DatasetSourceInput';
import { DataHelp, DataStep, hasDataHelp } from './DataStep';
import { AiSearchStep } from './AiSearchStep';
import { GenerationError } from './GenerationError';
import { ModelDetails } from './ModelDetails';
import { ModelStep } from './ModelStep';
import { PublishStep } from './PublishStep';
import {
    SiteRecap,
    type EditableStep,
    type SiteRecapChoices,
} from './SiteRecap';
import { PersonalizationStep } from './PersonalizationStep';
import { getPreselectedTheme } from './ThemeStep';
import { useGetAvailableThemes } from '../configTenant/useGetAvailableThemes';
import { useDisplayableModels } from './useDisplayableModels';
import { useGenerateSite } from './useGenerateSite';
import { getUploadView } from './uploadSteps';
import { WizardLayout } from './WizardLayout';
import { WizardWelcome } from './WizardWelcome';
import { WizardStepper } from './WizardStepper';
import { getDataSummary } from './wizardSummary';
import {
    getDisplayedSteps,
    getStepsProgress,
} from '../siteGeneration/displayedSteps';
import { SiteGenerationContent } from '../siteGeneration/SiteGenerationContent';
import { SiteGenerationHeader } from '../siteGeneration/SiteGenerationHeader';
import { SiteGenerationSteps } from '../siteGeneration/SiteGenerationSteps';
import { useGenerationDisplay } from '../siteGeneration/useGenerationDisplay';
import { useSiteGeneration } from '../siteGeneration/useSiteGeneration';
import {
    forgetWizardChoices,
    forgetWizardDraft,
    recallWizardChoices,
    recallWizardDraft,
    rememberWizardChoices,
    rememberWizardDraft,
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
    // asked only when the model offers it
    aiSearch: boolean;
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
    // the link to the manual mode of the first step
    onManual: () => void;
    // what the recap of the last step shows, and where it sends back
    recap: SiteRecapChoices;
    onEdit: (step: EditableStep) => void;
};

type WizardStep = {
    // the label in the column of steps, and the title of the page
    labelKey: string;
    titleKey: string;
    optional?: boolean;
    Component: ComponentType<StepProps>;
    // a column on the right of the step
    Aside?: ComponentType<StepProps>;
    // no column at all while there is nothing to show in it
    hasAside?: (props: StepProps) => boolean;
    canContinue: (state: WizardState) => boolean;
};

// the displayed error is about the model or the data: these cannot fix it
const KEYS_KEEPING_ERROR: (keyof WizardState)[] = [
    'siteName',
    'siteDescription',
    'theme',
    'autoPublish',
    'aiSearch',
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
    autoPublish: true,
    aiSearch: true,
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

const chooseModel = (
    models: CatalogModel[],
    modelId: string,
): Partial<WizardState> => ({
    modelId,
    // open the first import type allowed by the model
    tab:
        models.find((model) => model.id === modelId)?.importTypes[0] ??
        INITIAL_STATE.tab,
    // the inputs of the previous model may not be offered anymore
    files: INITIAL_STATE.files,
    lostFileNames: INITIAL_STATE.lostFileNames,
    url: INITIAL_STATE.url,
    text: INITIAL_STATE.text,
    // forgets the theme picked for the previous model
    theme: INITIAL_STATE.theme,
    aiSearch: INITIAL_STATE.aiSearch,
});

const ModelStepContent = ({ state, onChange, models, onManual }: StepProps) => (
    <ModelStep
        models={models}
        selectedId={state.modelId}
        onManual={onManual}
        onSelect={(modelId) => onChange(chooseModel(models, modelId))}
    />
);

const ModelStepAside = ({ model }: StepProps) =>
    model ? <ModelDetails model={model} /> : null;

const modelStep: WizardStep = {
    labelKey: 'site_wizard_step_model',
    titleKey: 'site_wizard_model_title',
    Component: ModelStepContent,
    Aside: ModelStepAside,
    hasAside: ({ model }) => !!model,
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
        acceptedFiles={getModelAcceptedFiles(model?.loader)}
    />
);

const DataStepAside = ({ model }: StepProps) =>
    model ? <DataHelp model={model} /> : null;

const dataStep: WizardStep = {
    labelKey: 'site_wizard_step_data',
    titleKey: 'site_wizard_data_title',
    Component: DataStepContent,
    Aside: DataStepAside,
    hasAside: ({ model }) => !!model && hasDataHelp(model),
    canContinue: (state) => getDatasetSource(state) !== null,
};

const PersonalizationStepContent = ({
    state,
    onChange,
    model,
    themesQuery,
}: StepProps) => (
    <PersonalizationStep
        siteName={state.siteName}
        onSiteNameChange={(siteName) => onChange({ siteName })}
        siteDescription={state.siteDescription}
        onSiteDescriptionChange={(siteDescription) =>
            onChange({ siteDescription })
        }
        themeStepProps={{
            model,
            themes: themesQuery.data,
            isLoading: themesQuery.isLoading,
            // a failed refetch keeps the list loaded before
            hasError: !!themesQuery.error && !themesQuery.data,
            theme: state.theme,
            onThemeChange: (theme) => onChange({ theme }),
        }}
    />
);

const personalizationStep: WizardStep = {
    labelKey: 'site_wizard_step_personalization',
    titleKey: 'site_wizard_personalization_title',
    optional: true,
    Component: PersonalizationStepContent,
    // once the themes are loaded, or failed to
    canContinue: (state) => !!state.theme,
};

const AiSearchStepContent = ({ state, onChange }: StepProps) => (
    <AiSearchStep
        aiSearch={state.aiSearch}
        onAiSearchChange={(aiSearch) => onChange({ aiSearch })}
    />
);

const aiSearchStep: WizardStep = {
    labelKey: 'site_wizard_ai_search_title',
    titleKey: 'site_wizard_ai_search_title',
    Component: AiSearchStepContent,
    canContinue: () => true,
};

const PublishStepContent = ({ state, onChange }: StepProps) => (
    <PublishStep
        autoPublish={state.autoPublish}
        onAutoPublishChange={(autoPublish) => onChange({ autoPublish })}
    />
);

const PublishStepAside = ({ recap, models, onEdit }: StepProps) => (
    <SiteRecap choices={recap} models={models} onEdit={onEdit} />
);

const publishStep: WizardStep = {
    labelKey: 'site_wizard_publish_title',
    titleKey: 'site_wizard_publish_title',
    Component: PublishStepContent,
    Aside: PublishStepAside,
    canContinue: () => true,
};

// the AI search is asked only when the model offers it
const getSteps = (model?: CatalogModel): WizardStep[] => [
    modelStep,
    dataStep,
    personalizationStep,
    ...(offersAiSearch(model) ? [aiSearchStep] : []),
    publishStep,
];

// the steps before the AI search are the same for every model
const DATA_STEP_INDEX = getSteps().indexOf(dataStep);

// a reload loses the files: back to the data step to select them again. The
// models may still be loading, so the steps of the model are not known yet:
// the wizard brings the index within them on render (stepIndex)
const restoreDraft = (): { index: number; state: WizardState } | null => {
    const draft = recallWizardDraft();
    if (!draft) {
        return null;
    }
    const state = fromRemembered(draft.choices);
    return {
        state,
        index:
            draft.index > DATA_STEP_INDEX && !getDatasetSource(state)
                ? DATA_STEP_INDEX
                : Math.max(draft.index, 0),
    };
};

// a generation error is mostly about the data: show it from the data step on
const FIRST_STEP_WITH_ERROR = DATA_STEP_INDEX;

// dismissed: the user took the link to the manual mode of the first step (the
// dismissal is remembered); cancelled: the user left with "Quitter
// l'assistant". Once the upload is queued, the wizard does not leave by
// itself: it keeps its choices, for a retry of the data import.
export type SiteWizardLeaveReason = 'dismissed' | 'cancelled';

// why the progress dialog reopens the wizard after a failed data import:
// send the same data again, or change them (the loader read no line)
export type SiteWizardReopen = 'retryImport' | 'changeData';

type SiteWizardProps = {
    onLeave: (reason: SiteWizardLeaveReason) => void;
    // a new count for each reopen
    reopen?: { action: SiteWizardReopen; count: number };
    // the generated site is closed, published or not
    onSuccessClose?: () => void;
    // opened to generate from a model: no welcome, the first model chosen
    startsOnFirstStep?: boolean;
};

export const SiteWizard = ({
    onLeave,
    reopen,
    onSuccessClose,
    startsOnFirstStep = false,
}: SiteWizardProps) => {
    const { translate, locale } = useTranslate();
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
    // fetched from the start, before the theme step that needs it
    const themesQuery = useGetAvailableThemes({
        // the step falls back to a theme without the list: no need to wait
        retry: false,
    });
    // the welcome comes before the first step; a reopen skips it. Generating
    // from a model starts over: a draft left in the tab (by the logo or the
    // back button) is dropped.
    const [draft] = useState(() => {
        if (startsOnFirstStep) {
            forgetWizardDraft();
            return null;
        }
        return restoreDraft();
    });
    const [hasStarted, setHasStarted] = useState(!!draft || startsOnFirstStep);
    // may be past the last step, for a draft: see stepIndex
    const [index, setIndex] = useState(draft?.index ?? 0);
    const [userState, setState] = useState<WizardState>(() =>
        draft
            ? draft.state
            : startsOnFirstStep && models[0]
              ? { ...INITIAL_STATE, ...chooseModel(models, models[0].id) }
              : INITIAL_STATE,
    );
    const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
    // what the open confirmation leaves with
    const [leaveReason, setLeaveReason] =
        useState<SiteWizardLeaveReason>('cancelled');
    const [isStopConfirmOpen, setIsStopConfirmOpen] = useState(false);
    const isSubmittingRef = useRef(false);
    // the generation sent last: the upload stays on screen until the
    // generation shows, without the last step in between
    const [sentRunId, setSentRunId] = useState<string>();
    // the choices of the generation running before a reload, for its recap
    const [recalledAtMount] = useState(recallWizardChoices);

    const model = models.find(({ id }) => id === userState.modelId);
    const steps = getSteps(model);
    // a draft left on a step the model no longer has (its AI search): its
    // last step
    const stepIndex = Math.min(index, steps.length - 1);
    const step = steps[stepIndex];
    const isLastStep = stepIndex === steps.length - 1;
    const { Component, Aside } = step;
    const state = {
        ...userState,
        theme:
            userState.theme ||
            (themesQuery.isLoading
                ? ''
                : getPreselectedTheme(model, themesQuery.data)),
    };

    const uploadView = model
        ? getUploadView(model, {
              ...state,
              aiSearch: offersAiSearch(model) && state.aiSearch,
          })
        : undefined;
    const uploadSteps = uploadView ? getDisplayedSteps(uploadView) : [];
    const { generation } = useSiteGeneration();
    const generationDisplay = useGenerationDisplay('wizard');
    // the upload is shown as the generation that follows it
    const isUploadShown =
        !!model &&
        (isGenerating || (!!sentRunId && generation?.runId !== sentRunId));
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

    const close = (reason: SiteWizardLeaveReason) => {
        setHasStarted(false);
        setIndex(0);
        setState(INITIAL_STATE);
        forgetWizardChoices();
        forgetWizardDraft();
        setIsCancelConfirmOpen(false);
        // the page stays while an error is displayed
        clearError();
        onLeave(reason);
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
        setSentRunId(undefined);
        try {
            const runId = await generate(fromModel, source, {
                siteName: fromState.siteName,
                siteDescription: fromState.siteDescription,
                theme: fromState.theme,
                autoPublish: fromState.autoPublish,
                aiSearch: offersAiSearch(fromModel) && fromState.aiSearch,
            });
            rememberWizardChoices(toRemembered(fromState, runId));
            // the generation takes over: a reload shows it, not the steps
            forgetWizardDraft();
            setSentRunId(runId);
        } catch {
            // the error is displayed from useGenerateSite
        } finally {
            isSubmittingRef.current = false;
        }
    };

    const handleReopen = (action: SiteWizardReopen) => {
        // even when there is nothing to reopen: it starts over on the first step
        setHasStarted(true);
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
        setIndex(DATA_STEP_INDEX);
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

    // the steps survive a reload, until the generation is sent. Not the
    // pasted text, written on each keystroke: a large one would slow the
    // typing, and could exceed the storage quota. A reload loses it, as the
    // files.
    useEffect(() => {
        if (hasStarted && !sentRunId && !isGenerating) {
            rememberWizardDraft({
                index,
                choices: { ...toRemembered(userState), text: '' },
            });
        }
    }, [hasStarted, index, userState, sentRunId, isGenerating]);

    const handleNext = () => {
        if (isLastStep) {
            handleGenerate();
            return;
        }
        setIndex(stepIndex + 1);
    };

    // nothing chosen yet: nothing to lose
    const handleLeave = (reason: SiteWizardLeaveReason) => {
        // on the first step, the model is chosen by default: nothing to lose
        if (stepIndex === 0 || !userState.modelId) {
            close(reason);
            return;
        }
        setLeaveReason(reason);
        setIsCancelConfirmOpen(true);
    };

    const getRecap = (
        from: WizardState,
        fileNames: string[],
    ): SiteRecapChoices => {
        const theme = themesQuery.data?.find(
            ({ value }) => value === from.theme,
        );
        const fromModel = models.find(({ id }) => id === from.modelId);
        return {
            modelId: from.modelId,
            dataSummary: getDataSummary(
                { tab: from.tab, fileNames, url: from.url },
                translate,
            ),
            siteName: from.siteName,
            theme: theme ? theme.name[locale] : '',
            autoPublish: from.autoPublish,
            ...(offersAiSearch(fromModel) ? { aiSearch: from.aiSearch } : {}),
        };
    };
    const recap = getRecap(
        state,
        state.files.map(({ file }) => file.name),
    );
    const dataSummary = recap.dataSummary;

    const stepProps: StepProps = {
        state,
        onChange: handleChange,
        models,
        model,
        themesQuery,
        onManual: () => handleLeave('dismissed'),
        recap,
        onEdit: (target) => {
            const edited = steps.indexOf(
                {
                    model: modelStep,
                    data: dataStep,
                    personalization: personalizationStep,
                    aiSearch: aiSearchStep,
                }[target],
            );
            // a step the wizard does not show (no AI search offered)
            if (edited !== -1) {
                setIndex(edited);
            }
        },
    };

    const getSummary = (summarized: WizardStep) => {
        if (summarized === modelStep && model) {
            return translate(getModelNameKey(model.id));
        }
        return summarized === dataStep ? dataSummary : undefined;
    };

    const popups = (
        <>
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
                onConfirm={() => close(leaveReason)}
            />
        </>
    );

    if (isUploadShown) {
        return (
            <>
                <WizardLayout
                    maxWidth={1120}
                    aside={<SiteRecap choices={recap} models={models} />}
                >
                    <SiteGenerationHeader
                        progress={getStepsProgress(uploadSteps)}
                    />
                    <SiteGenerationSteps
                        steps={uploadSteps}
                        cards
                        appear
                        view={uploadView}
                        uploadProgress={uploadProgress}
                    />
                    <Box display="flex" mt={3.5}>
                        {canCancel && (
                            <Button
                                variant="outlined"
                                sx={{ minHeight: 44 }}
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
                    </Box>
                </WizardLayout>
                {popups}
            </>
        );
    }

    if (
        generationDisplay.generation &&
        (generationDisplay.isOpen || generationDisplay.isSuccess)
    ) {
        // after a reload, the choices come back from the tab, only those of
        // this generation
        const generationRecap = userState.modelId
            ? recap
            : recalledAtMount &&
                recalledAtMount.runId === generationDisplay.generation.runId
              ? getRecap(
                    fromRemembered(recalledAtMount),
                    recalledAtMount.fileNames,
                )
              : null;
        return (
            <WizardLayout
                maxWidth={1120}
                aside={
                    generationRecap && (
                        <SiteRecap
                            choices={generationRecap}
                            models={models}
                            isDone={generationDisplay.isSuccess}
                        />
                    )
                }
            >
                <SiteGenerationContent
                    generation={generationDisplay.generation}
                    isSuccess={generationDisplay.isSuccess}
                    onSuccessClose={() => {
                        generationDisplay.closeSuccess();
                        onSuccessClose?.();
                    }}
                    onHold={generationDisplay.hold}
                    isPage
                />
            </WizardLayout>
        );
    }

    if (!hasStarted) {
        return (
            <WizardLayout maxWidth={1040}>
                <WizardWelcome
                    models={models}
                    onStart={() => {
                        // the first model is chosen by default
                        if (!userState.modelId && models[0]) {
                            setState((current) => ({
                                ...current,
                                ...chooseModel(models, models[0].id),
                            }));
                        }
                        setHasStarted(true);
                    }}
                    // no model chosen yet: nothing to confirm
                    onManual={() => onLeave('dismissed')}
                />
            </WizardLayout>
        );
    }

    return (
        <>
            <WizardLayout
                stepper={
                    <WizardStepper
                        steps={steps.map((wizardStep) => ({
                            label: translate(wizardStep.labelKey),
                            optional: wizardStep.optional,
                            summary: getSummary(wizardStep),
                        }))}
                        current={stepIndex}
                        onLeave={() => handleLeave('cancelled')}
                    />
                }
                aside={
                    Aside &&
                    (!step.hasAside || step.hasAside(stepProps)) && (
                        <Aside {...stepProps} />
                    )
                }
                reservesAside
            >
                {/* the same header on every step */}
                <Box mb={3}>
                    <Typography
                        color="primary"
                        fontSize={13}
                        fontWeight={500}
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                    >
                        {translate('site_wizard_step_of', {
                            index: stepIndex + 1,
                            total: steps.length,
                        })}
                    </Typography>
                    <Typography
                        variant="h1"
                        fontSize={24}
                        fontWeight={400}
                        lineHeight={1.334}
                        mt={1}
                    >
                        {translate(step.titleKey)}
                    </Typography>
                </Box>
                {error && stepIndex >= FIRST_STEP_WITH_ERROR && (
                    <GenerationError error={error} />
                )}
                <Component {...stepProps} />
                <Divider sx={{ my: 3 }} />
                <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                >
                    <Box>
                        {stepIndex > 0 && (
                            <Button
                                color="inherit"
                                startIcon={<ArrowBackIcon />}
                                onClick={() => setIndex(stepIndex - 1)}
                                disabled={isGenerating}
                                // its icon on the edge of the content above
                                sx={{ ml: -1 }}
                            >
                                {translate('site_wizard_previous')}
                            </Button>
                        )}
                    </Box>
                    <Box display="flex" gap={1}>
                        <Button
                            variant="contained"
                            color="primary"
                            endIcon={
                                isLastStep ? undefined : <ArrowForwardIcon />
                            }
                            onClick={handleNext}
                            disabled={!step.canContinue(state) || isGenerating}
                            sx={
                                isLastStep
                                    ? { minHeight: 48, px: 3.5, fontSize: 16 }
                                    : undefined
                            }
                        >
                            {translate(
                                isLastStep
                                    ? 'site_wizard_generate'
                                    : 'site_wizard_next',
                            )}
                        </Button>
                    </Box>
                </Box>
            </WizardLayout>
            {popups}
        </>
    );
};
