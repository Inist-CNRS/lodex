import { useCallback, useState } from 'react';
import { isSiteGenerationActive } from '@lodex/common';
import { useSiteGeneration } from './useSiteGeneration';

// the generation of the wizard (the simplified mode) or of a data add
export type GenerationKind = 'wizard' | 'addData';

// The generation of the given kind to show: an active one, and one of the
// wizard seen running that is done, to tell so until it is closed. One
// already done when the admin opens does not come back; a data add closes
// at once, unless its AI search failed: that is to tell.
export const useGenerationDisplay = (kind: GenerationKind) => {
    // held during a retried data import (useSiteGeneration)
    const { generation: current, hold } = useSiteGeneration();
    const generation =
        current && (current.kind === 'addData') === (kind === 'addData')
            ? current
            : undefined;
    const status = generation?.status;
    const isOpen = isSiteGenerationActive(status);
    // set while rendering: an effect would close the view for a frame
    const [wasSeenRunning, setWasSeenRunning] = useState(false);
    const staysOnceDone =
        status === 'done' &&
        (kind === 'wizard' || !!generation?.aiSearchFailure);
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
