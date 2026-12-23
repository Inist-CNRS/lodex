import { useEffect } from 'react';
import Link from '@lodex/frontend-common/components/Link';
import Container from '@mui/material/Container';
import GlobalStyles from '@mui/material/GlobalStyles';

import { version } from '../../../package.json';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

const link = `//github.com/Inist-CNRS/lodex/releases/tag/v${version}`;

// Keeps the version at the bottom of the window when the page is short:
// #root fills what the theme's header and footer leave of the window. Not on
// the body, as a flex body would stop the margins of the theme from
// collapsing; not in a theme that wraps #root (istex-legacy).
const stickToBottom = {
    'body > #root': {
        display: 'flex',
        flexDirection: 'column',
        minHeight: 'calc(100vh - var(--lodex-outside-root, 0px))',
    },
    'body > #root > #version': { marginTop: 'auto' },
} as const;

// The height of the page outside of #root, kept up to date in a CSS variable
const useOutsideRootHeight = () =>
    useEffect(() => {
        const { body } = document;
        const root = document.getElementById('root');
        if (root?.parentElement !== body) {
            return;
        }
        // with its margin: the one of the footer can stick out of the body
        const getBottom = (element: Element) =>
            element.getBoundingClientRect().bottom +
            parseFloat(getComputedStyle(element).marginBottom);
        const measure = () => {
            const bodyBottom =
                Math.max(
                    getBottom(body),
                    ...[...body.children]
                        .filter((element) =>
                            ['static', 'relative'].includes(
                                getComputedStyle(element).position,
                            ),
                        )
                        .map(getBottom),
                ) + window.scrollY;
            body.style.setProperty(
                '--lodex-outside-root',
                `${bodyBottom - root.offsetHeight}px`,
            );
        };
        measure();
        // the header and the footer: #root resizes with what is written here
        const observer = new ResizeObserver(measure);
        [...body.children]
            .filter((element) => element !== root)
            .forEach((element) => observer.observe(element));
        return () => observer.disconnect();
    }, []);

export const VersionComponent = () => {
    const { translate } = useTranslate();
    useOutsideRootHeight();
    return (
        <div id="version">
            <GlobalStyles styles={stickToBottom} />
            <Container
                maxWidth="xl"
                className="container version-container"
                style={{
                    color: 'gray',
                    fontSize: '12px',
                    fontWeight: '300',
                    right: '10px',
                    width: '100%',
                    padding: '10px',
                    textAlign: 'right',
                    paddingBottom: 85,
                }}
            >
                {translate('powered')}{' '}
                <strong>
                    Lodex <Link href={link}>{version}</Link>
                </strong>
            </Container>
        </div>
    );
};

export default VersionComponent;
