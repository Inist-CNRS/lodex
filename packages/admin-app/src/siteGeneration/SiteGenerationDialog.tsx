import { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useRouteMatch } from 'react-router-dom';
import { Dialog } from '@mui/material';
import { isSiteGenerationActive, toast } from '@lodex/common';
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { loadEnrichments } from '../enrichment';
import { loadParsingResult } from '../parsing';
import { loadPrecomputed } from '../precomputed';
import { loadPublication } from '../publication';
import { loadSubresources } from '../subresource';
import { SITE_MODEL_QUERY_KEY } from '../upload/useSiteModel';
import { GENERATION_DIALOG_PAPER_PROPS } from '../siteWizard/wizardDialogPaper';
import { SITE_WIZARD_PATH } from '../siteWizard/paths';
import { forgetWizardChoices } from '../siteWizard/wizardMemory';
import { SiteGenerationContent } from './SiteGenerationContent';
import { useGenerationDisplay } from './useGenerationDisplay';
import { useSiteGeneration, useSiteGenerationPush } from './useSiteGeneration';

// Mounted once in the app: the end of any generation reloads the admin, a
// generation of the wizard is followed on its page, a data add in a popup.
export const SiteGenerationDialog = () => {
    const { translate } = useTranslate();
    const dispatch = useDispatch();
    const queryClient = useQueryClient();
    const { generation } = useSiteGeneration();
    // a generation started from anywhere shows without waiting for a poll
    useSiteGenerationPush();
    const wizard = useGenerationDisplay('wizard');
    const dataAdd = useGenerationDisplay('addData');
    const isWizardPage = !!useRouteMatch(SITE_WIZARD_PATH);
    const status = generation?.status;
    const previousStatus = useRef(status);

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

    if (wizard.isOpen && !isWizardPage) {
        return <Redirect to={SITE_WIZARD_PATH} />;
    }

    if (!dataAdd.generation || !(dataAdd.isOpen || dataAdd.isSuccess)) {
        return null;
    }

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
            <SiteGenerationContent
                generation={dataAdd.generation}
                // a data add closes at once once done, unless its AI search
                // failed
                isSuccess={dataAdd.isSuccess}
                onSuccessClose={dataAdd.closeSuccess}
                onHold={dataAdd.hold}
            />
        </Dialog>
    );
};
