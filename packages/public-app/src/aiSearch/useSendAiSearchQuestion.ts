import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useReCaptcha } from '../annotation/useReCaptacha';
import { aiSearchRequest, type AiSearchError } from './aiSearchRequest';
import {
    aiSearchDiscussionKey,
    type AiSearchDiscussion,
} from './useAiSearchDiscussion';

const DEFAULT_ERROR = 'ai_search_answer_error';

export const useSendAiSearchQuestion = (discussionId: string | null) => {
    const queryClient = useQueryClient();
    const { requestReCaptchaToken } = useReCaptcha();
    // the language the site is shown in, which the visitor may have switched:
    // the API answers an out-of-scope question in it
    const { locale } = useTranslate();

    const mutation = useMutation({
        mutationFn: async (question: string) => {
            const reCaptchaToken = await requestReCaptchaToken('ai_search');
            return aiSearchRequest<AiSearchDiscussion>(
                '/api/ai-search/messages',
                'POST',
                {
                    question,
                    locale,
                    ...(discussionId ? { discussionId } : {}),
                    ...(reCaptchaToken ? { reCaptchaToken } : {}),
                    // the answer keeps the calls to the web services: the
                    // API only grants it to an admin
                    debug: true,
                },
            );
        },
        // the page decides whether it opens the discussion: the visitor may
        // have opened another one meanwhile
        onSuccess: async (data) => {
            const queryKey = aiSearchDiscussionKey(data.discussionId);
            // an in-flight GET must not overwrite the new messages
            await queryClient.cancelQueries(queryKey);
            // the API only returns the new question and its pending answer;
            // a refetch may already contain them: merge by id
            queryClient.setQueryData<AiSearchDiscussion>(
                queryKey,
                (previous) => {
                    const ids = new Set(data.messages.map(({ id }) => id));
                    return {
                        discussionId: data.discussionId,
                        messages: [
                            ...(previous?.messages ?? []).filter(
                                ({ id }) => !ids.has(id),
                            ),
                            ...data.messages,
                        ],
                    };
                },
            );
        },
        onError: (error: AiSearchError) => {
            // a 409 means an answer is already on its way: show it
            if (error.code === 409 && discussionId) {
                queryClient.invalidateQueries(
                    aiSearchDiscussionKey(discussionId),
                );
            }
        },
    });

    // isLoading only changes on the next render: two Enter presses in a row
    // would both get through and create two discussions
    const inFlightRef = useRef(false);

    /**
     * Resolves with the sent discussion, with the translation key of the error,
     * or with null when a question is already being sent.
     */
    const { mutateAsync } = mutation;
    const sendQuestion = useCallback(
        async (
            question: string,
        ): Promise<{ discussionId: string } | { error: string } | null> => {
            if (inFlightRef.current) {
                return null;
            }
            inFlightRef.current = true;
            try {
                const data = await mutateAsync(question);
                return { discussionId: data.discussionId };
            } catch (error) {
                const { message } = error as AiSearchError;
                const isKnown =
                    message?.startsWith('ai_search_') ||
                    message === 'error_recaptcha_verification_failed';
                return { error: isKnown ? message : DEFAULT_ERROR };
            } finally {
                inFlightRef.current = false;
            }
        },
        [mutateAsync],
    );

    return { sendQuestion, isSending: mutation.isLoading };
};
