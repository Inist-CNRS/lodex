import { useCallback, useState } from 'react';
import { isSiteGenerationActive, type SiteGenerationView } from '@lodex/common';
import { useSiteGeneration } from './useSiteGeneration';

// the generation of the wizard (the simplified mode) or of a data add
export type GenerationKind = 'wizard' | 'addData';

// The generation of the given kind to show: an active one, and one of the
// wizard seen running that is done, to tell so until it is closed. One
// already done when the admin opens does not come back; a data add closes
// at once: nothing new to tell.
export const useGenerationDisplay = (kind: GenerationKind) => {
    const { generation: liveGeneration } = useSiteGeneration();
    // a retried data import is stopped (pushed at once) long before the
    // relaunch answers: the view stays as it was until the next one takes over
    const [heldGeneration, hold] = useState<SiteGenerationView>();
    const current = heldGeneration ?? liveGeneration;
    const generation =
        current && (current.kind === 'addData') === (kind === 'addData')
            ? current
            : undefined;
    const status = generation?.status;
    const isOpen = isSiteGenerationActive(status);
    // set while rendering: an effect would close the view for a frame
    const [wasSeenRunning, setWasSeenRunning] = useState(false);
    const staysOnceDone = status === 'done' && kind === 'wizard';
    if (isOpen !== wasSeenRunning && (isOpen || !staysOnceDone)) {
        setWasSeenRunning(isOpen);
    }
    const closeSuccess = useCallback(() => setWasSeenRunning(false), []);
    return {
        generation,
        isOpen,
        isSuccess: wasSeenRunning && staysOnceDone,
        closeSuccess,
        hold,
    };
};
