import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { toast } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type { StoredDiscussion } from './aiSearchStorage';
import { discussionToText, exportFileName } from './discussionToText';
import { downloadText } from './downloadText';
import { getInstanceName } from './instanceName';
import {
    aiSearchDiscussionKey,
    fetchAiSearchDiscussion,
} from './useAiSearchDiscussion';

// Downloads a discussion as a text file. When it fails, at any step, says so
// in a toast, which outlives the drawer of the list.
export const useExportDiscussion = () => {
    const queryClient = useQueryClient();
    const store = useStore();
    const history = useHistory();
    const { translate, locale } = useTranslate();

    return useCallback(
        async (discussion: StoredDiscussion): Promise<void> => {
            try {
                // always asked again: another tab may have continued it
                const { messages } = await queryClient.fetchQuery({
                    queryKey: aiSearchDiscussionKey(discussion.id),
                    queryFn: () => fetchAiSearchDiscussion(discussion.id),
                });
                const toHref = (pathname: string) =>
                    window.location.origin + history.createHref({ pathname });
                const title =
                    discussion.title ||
                    translate('ai_search_untitled_discussion');
                const now = new Date();
                await downloadText(
                    discussionToText(messages, {
                        title,
                        instanceName: getInstanceName(store.getState()),
                        instanceUrl: toHref('/'),
                        exportedAt: now,
                        toHref,
                        translate,
                        locale,
                    }),
                    exportFileName(title, now),
                );
            } catch {
                toast(translate('ai_search_export_error'), { type: 'error' });
            }
        },
        [queryClient, store, history, translate, locale],
    );
};
