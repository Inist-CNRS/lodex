import type { AiSearchMessage } from '@lodex/common';
import {
    answerBodyToText,
    createSourceNumbering,
    formatSources,
} from './answerToText';

type DiscussionToTextOptions = {
    // an untitled discussion already has its default label
    title: string;
    instanceName: string;
    // absolute
    instanceUrl: string;
    exportedAt: Date;
    // prefixes a resource path with the absolute base of the site
    toHref: (pathname: string) => string;
    translate: (key: string, options?: Record<string, unknown>) => string;
    locale: 'fr' | 'en';
};

// A discussion as a text file: the instance, each question and answer with
// its date, then every cited resource once, numbered across the answers
export const discussionToText = (
    messages: AiSearchMessage[],
    {
        title,
        instanceName,
        instanceUrl,
        exportedAt,
        toHref,
        translate,
        locale,
    }: DiscussionToTextOptions,
): string => {
    const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'short' });
    const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
    const formatDate = (value: Date | string) => {
        const date = new Date(value);
        return translate('ai_search_export_datetime', {
            date: dateFormat.format(date),
            time: timeFormat.format(date),
        });
    };

    const numbering = createSourceNumbering();
    const answerText = (message: AiSearchMessage) => {
        if (message.status === 'pending') {
            return translate('ai_search_export_pending');
        }
        if (message.status === 'error') {
            return translate('ai_search_export_failed', {
                error: translate(message.error ?? 'ai_search_answer_error'),
            });
        }
        return answerBodyToText(
            message.content,
            message.documents ?? [],
            numbering,
        );
    };

    const blocks = [
        [
            title,
            translate('ai_search_export_heading', { instance: instanceName }),
            instanceUrl,
            translate('ai_search_export_date', {
                date: formatDate(exportedAt),
            }),
        ].join('\n'),
        ...messages.map((message) => {
            const [key, body] =
                message.role === 'user'
                    ? ['ai_search_export_question', message.content]
                    : ['ai_search_export_answer', answerText(message)];
            return `${translate(key, { date: formatDate(message.createdAt) })}\n${body}`;
        }),
    ];
    if (numbering.cited.length) {
        blocks.push(
            formatSources(
                numbering.cited,
                translate('ai_search_copied_sources'),
                toHref,
            ),
        );
    }
    return blocks.join('\n\n');
};

const MAX_FILE_TITLE_LENGTH = 100;

const pad = (value: number) => String(value).padStart(2, '0');

// `<title>-<YYYY-MM-DD>.txt`, safe on any file system
export const exportFileName = (title: string, date: Date): string => {
    const safe = title
        // eslint-disable-next-line no-control-regex
        .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '-')
        .replace(/\s+/g, ' ')
        .replace(/^[\s.]+/, '');
    // cut by code point: an emoji is never cut in half; the end is trimmed
    // after the cut
    const capped = Array.from(safe)
        .slice(0, MAX_FILE_TITLE_LENGTH)
        .join('')
        .replace(/[\s.]+$/, '');
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return `${capped || 'discussion'}-${day}.txt`;
};
