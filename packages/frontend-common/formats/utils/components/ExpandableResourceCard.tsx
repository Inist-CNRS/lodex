import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import classnames from 'classnames';
import { Box } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import Link from '../../../components/Link';
import stylesToClassname from '../../../utils/stylesToClassName';
import { useTranslate } from '../../../i18n/I18NContext';
import { clampLines, toLines, type Lines } from '../lines';

// the unfolded card shows every information whole
const NO_LIMIT = { title: 0, subtitle: 0, summary: 0, details: 0 };

const linkBase = {
    // a theme can make the link a flex row (see the container)
    width: '100%',
    ':hover': {
        textDecoration: 'none !important',
        color: 'inherit',
    },
    ':focus': {
        textDecoration: 'none !important',
        color: 'inherit',
    },
};

const styles: Record<string, CSSProperties> = stylesToClassname(
    {
        container: {
            // fill the link: a theme can make it a flex row (the Istex theme
            // makes the links of a .property inline-flex, with a new tab icon
            // after them), the card must still take the whole width
            flexGrow: 1,
            // a flex item is as wide as its longest word by default: let it
            // shrink, and break a long unbroken title (URL, ark) inside it
            minWidth: 0,
            overflowWrap: 'anywhere',
            display: 'flex',
            flexDirection: 'column',
            padding: '1rem',
            paddingRight: '2.5rem',
            border: `1px solid var(--neutral-dark-light)`,
            backgroundColor: 'var(--contrast-main)',
            ':hover': {
                backgroundColor: 'var(--neutral-dark-very-light)',
            },
            marginBottom: '1rem',
            position: 'relative',
        },
        link: {
            color: 'black !important',
            ...linkBase,
        },
        // Applied instead of `link`, never with it: both colors are !important.
        activeLink: {
            color: `var(--secondary-main) !important`,
            ...linkBase,
        },
        title: {
            flex: '0 0 auto',
            fontWeight: 'bold',
            marginBottom: '.75rem',
        },
        description: {
            flex: '0 0 auto',
            marginBottom: '.75rem',
            overflow: 'hidden',
            transition: '1s',
        },
    },
    'search-result',
);

type ExpandableResourceCardProps = {
    domId?: string;
    title?: string;
    description?: string;
    to?: string | null;
    href?: string;
    routeAware?: boolean;
    target?: string;
    visited?: boolean; // shows the link in the secondary color
    onClick?: () => void;
    // the most lines of each information while the card is folded
    lines?: Lines;
    // the subtitle and the details, clamped to the lines they are given
    beforeDescription?: (lines: Required<Lines>) => ReactNode;
    afterDescription?: (lines: Required<Lines>) => ReactNode;
    // shown in the top-right corner, outside the link, in place of the
    // unfold arrow
    action?: ReactNode;
};

const ExpandableResourceCard = ({
    domId,
    title,
    description,
    to,
    href,
    routeAware,
    target,
    visited,
    onClick,
    lines: linesProp,
    beforeDescription,
    afterDescription,
    action,
}: ExpandableResourceCardProps) => {
    const { translate } = useTranslate();
    const [expanded, setExpanded] = useState(false);
    const lines = expanded ? NO_LIMIT : toLines(linesProp);
    const titleId = useId();

    const card = (
        <Link
            to={to}
            href={href}
            routeAware={routeAware}
            target={target}
            rel={target === '_blank' ? 'noopener noreferrer' : undefined}
            className={classnames(
                'search-result-link',
                visited ? styles.activeLink : styles.link,
            )}
            onClick={onClick}
            // the arrow button is inside the link: name the link after the
            // title only, not after its whole content with the button label
            aria-labelledby={title ? titleId : undefined}
        >
            <div
                id={domId}
                className={classnames('search-result', styles.container)}
            >
                {title && (
                    <Box
                        id={titleId}
                        className={classnames(
                            'search-result-title',
                            styles.title,
                        )}
                        title={title}
                        sx={clampLines(lines.title)}
                    >
                        {title}
                    </Box>
                )}
                {beforeDescription?.(lines)}
                {description && (
                    <Box
                        className={classnames(
                            'search-result-description',
                            styles.description,
                        )}
                        title={description}
                        sx={clampLines(lines.summary)}
                    >
                        {description}
                    </Box>
                )}
                {afterDescription?.(lines)}
                {!action && (
                    <ExpandMoreIcon
                        fontSize="large"
                        role="button"
                        tabIndex={0}
                        aria-hidden={false}
                        aria-expanded={expanded}
                        aria-label={translate(
                            expanded
                                ? 'resource_card_collapse'
                                : 'resource_card_expand',
                        )}
                        sx={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                            cursor: 'pointer',
                            transform: expanded
                                ? 'rotate(180deg)'
                                : 'rotate(0deg)',
                            transition: '0.6s',
                            padding: '5px',
                            borderRadius: '50%',
                            ':hover': {
                                backgroundColor:
                                    'var(--neutral-dark-very-light)',
                            },
                        }}
                        onClick={(event) => {
                            event.stopPropagation();
                            event.preventDefault();
                            setExpanded(!expanded);
                        }}
                        onKeyDown={(event) => {
                            if (event.key !== 'Enter' && event.key !== ' ') {
                                return;
                            }
                            // the arrow is inside the link: unfold without following it
                            event.stopPropagation();
                            event.preventDefault();
                            // a held key repeats keydown: toggle once, like a native button
                            if (!event.repeat) {
                                setExpanded(!expanded);
                            }
                        }}
                    />
                )}
            </div>
        </Link>
    );

    if (!action) {
        return card;
    }

    // the action is not in the link, and sits on the card box (the margin
    // of the container is at its bottom)
    return (
        <Box sx={{ position: 'relative' }}>
            {card}
            <Box sx={{ position: 'absolute', top: 0, right: 0 }}>{action}</Box>
        </Box>
    );
};

export default ExpandableResourceCard;
