import { useCallback } from 'react';
import { useStore } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { toast } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import downloadFile from '@lodex/frontend-common/utils/downloadFile';
import type { StoredDiscussion } from './aiSearchStorage';
import { discussionToText, exportFileName } from './discussionToText';
import { getInstanceName } from './instanceName';
import { fetchAiSearchDiscussion } from './useAiSearchDiscussion';

// Downloads a discussion as a text file. When it fails, at any step, says so
// in a toast, which outlives the drawer of the list.
export const useExportDiscussion = () => {
    const store = useStore();
    const history = useHistory();
    const { translate, locale } = useTranslate();

    return useCallback(
        async (discussion: StoredDiscussion): Promise<void> => {
            try {
                // always asked again, as another tab may have continued it,
                // and outside the query cache, where sending a question in
                // this discussion would cancel the request
                const { messages } = await fetchAiSearchDiscussion(
                    discussion.id,
                );
                const toHref = (pathname: string) =>
                    window.location.origin + history.createHref({ pathname });
                const title =
                    discussion.title ||
                    translate('ai_search_untitled_discussion');
                const now = new Date();
                const text = discussionToText(messages, {
                    title,
                    instanceName: getInstanceName(store.getState()),
                    instanceUrl: toHref('/'),
                    exportedAt: now,
                    toHref,
                    translate,
                    locale,
                });
                // file-saver frees the file only once the browser has it
                await downloadFile(
                    new Blob([text], { type: 'text/plain;charset=utf-8' }),
                    exportFileName(title, now),
                );
            } catch {
                toast(translate('ai_search_export_error'), { type: 'error' });
            }
        },
        [store, history, translate, locale],
    );
};
