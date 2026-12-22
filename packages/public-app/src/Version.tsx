import Link from '@lodex/frontend-common/components/Link';
import Container from '@mui/material/Container';
import GlobalStyles from '@mui/material/GlobalStyles';

import { version } from '../../../package.json';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

const link = `//github.com/Inist-CNRS/lodex/releases/tag/v${version}`;

// Keeps the version at the bottom of the window when the page is short. The
// body takes part in it: a theme can have a header and a footer around #root.
// Not in a theme that wraps #root (istex-legacy): it would shrink the wrapper.
const stickToBottom = {
    'body:has(> #root)': {
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
    },
    'body > #root': {
        flex: '1 0 auto',
        display: 'flex',
        flexDirection: 'column',
    },
    'body > #root > #version': { marginTop: 'auto' },
} as const;

export const VersionComponent = () => {
    const { translate } = useTranslate();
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
