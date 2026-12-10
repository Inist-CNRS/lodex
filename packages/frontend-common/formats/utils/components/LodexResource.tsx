import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { isLocalURL, getResourceUri } from '@lodex/common';
import Link from '../../../components/Link';
import stylesToClassname from '../../../utils/stylesToClassName';
import { clampLines, toLines, type Lines } from '../lines';
import { ResourceDetails, ResourceSubtitle } from './ResourceDetails';

// The card fills its grid cell and the footer (the similarity degree) is
// pushed to the bottom, so it is at the same height on every card of a row.
const fill = {
    display: 'flex',
    flexDirection: 'column',
    flex: '1',
};

const styles = stylesToClassname(
    {
        resource: fill,
        content: fill,
        footer: {
            marginTop: 'auto',
        },
        contentTitle: {
            fontSize: '16px',
            lineHeight: '20px',
            fontWeight: '400',
        },
        contentParagraph: {
            flex: '1 0 auto',
            color: '#A1A1A4',
            lineHeight: '16px',
        },
        contentLink: {
            ...fill,
            cursor: 'pointer',
            textDecoration: 'inherit',
            color: 'inherit',
            fill: 'inherit',
            ':hover': {
                textDecoration: 'inherit',
                color: 'inherit',
                fill: 'inherit',
            },
            ':active': {
                textDecoration: 'inherit',
                color: 'inherit',
                fill: 'inherit',
            },
        },
        contentCustomDiv: {},
    },
    'lodex-resource',
);

const NO_LINES_LIMIT = { title: 0, subtitle: 0, summary: 0, details: 0 };

interface LodexResourceProps {
    id?: string;
    url?: string;
    title?: string;
    summary?: string;
    // the most lines of each information
    lines?: Lines;
    subtitle?: string;
    detail1?: string;
    detail2?: string;
    openInNewTab?: boolean;
    footer?: ReactNode;
}

// see https://jsonfeed.org/version/1#items
const LodexResource = ({
    title: titleProps,
    id,
    url,
    openInNewTab = false,
    summary = '',
    lines: linesProps,
    subtitle,
    detail1,
    detail2,
    footer,
}: LodexResourceProps) => {
    // an empty title falls back to n/a too, so the card stays clickable
    const title = titleProps || 'n/a';
    // the "Lodex resource" format passes no lines: it shows the whole text
    const lines = toLines(linesProps, NO_LINES_LIMIT);

    if (!id) {
        return null;
    }

    const content = (
        // @ts-expect-error TS2339
        <div className={styles.content}>
            <Box
                // @ts-expect-error TS2339
                className={styles.contentTitle}
                title={title}
                sx={clampLines(lines.title)}
            >
                {title}
            </Box>
            <ResourceSubtitle
                classPrefix="lodex-resource"
                subtitle={subtitle}
                sx={clampLines(lines.subtitle)}
            />
            {/* a wrapper: the paragraph grows, its text is clamped */}
            {/*
             // @ts-expect-error TS2339 */}
            <div className={styles.contentParagraph}>
                <Box
                    title={summary || undefined}
                    sx={clampLines(lines.summary)}
                >
                    {summary}
                </Box>
            </div>
            <ResourceDetails
                classPrefix="lodex-resource"
                detail1={detail1}
                detail2={detail2}
                detailSx={clampLines(lines.details)}
            />
            {footer && (
                // @ts-expect-error TS2339
                <div data-resource-footer className={styles.footer}>
                    {footer}
                </div>
            )}
            {/*
             // @ts-expect-error TS2339 */}
            <div className={styles.contentCustomDiv} />
        </div>
    );

    const target = openInNewTab ? '_blank' : '';

    if (isLocalURL(id)) {
        return (
            // @ts-expect-error TS2339
            <div id={id} className={styles.resource}>
                <Link
                    // @ts-expect-error TS2339
                    className={styles.contentLink}
                    to={getResourceUri({ uri: id })}
                    target={target}
                >
                    {content}
                </Link>
            </div>
        );
    }

    return (
        // @ts-expect-error TS2339
        <div id={id} className={styles.resource}>
            {/*
             // @ts-expect-error TS2739 */}
            <Link className={styles.contentLink} href={url} target={target}>
                {content}
            </Link>
        </div>
    );
};

export default LodexResource;
