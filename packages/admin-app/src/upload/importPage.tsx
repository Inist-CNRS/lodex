import {
    alpha,
    Box,
    ButtonBase,
    Divider,
    type Theme,
    Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TuneIcon from '@mui/icons-material/Tune';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

// the layout shared by the import pages (classic and simplified)
export const importPageStyles = {
    // fills the page height, the input taking what is left; a short window
    // scrolls the page instead
    container: {
        width: '100%',
        minHeight: '100%',
        paddingX: { xs: 2, sm: 5 },
        paddingY: { xs: 2, sm: 4 },
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
    },
    actions: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1,
    },
    // the main action: large, and tinted even while disabled so it is seen
    // before a source is chosen
    uploadButton: {
        marginLeft: 'auto',
        paddingX: 4,
        '&.Mui-disabled': {
            color: 'common.white',
            bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.4),
        },
    },
};

const styles = {
    card: {
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        padding: 2,
        textAlign: 'left',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        '&:hover': { borderColor: 'primary.main' },
    },
    cardIcon: {
        display: 'grid',
        placeItems: 'center',
        flex: 'none',
        width: 40,
        height: 40,
        borderRadius: 2,
        color: 'primary.main',
        bgcolor: 'action.hover',
    },
};

export const ImportOrDivider = () => {
    const { translate } = useTranslate();
    return (
        <Divider>
            <Typography variant="body2" color="text.secondary">
                {translate('or')}
            </Typography>
        </Divider>
    );
};

type ImportOptionCardProps = {
    className: string;
    icon: ReactNode;
    title: string;
    description: string;
    onClick: () => void;
};

export const ImportOptionCard = ({
    className,
    icon,
    title,
    description,
    onClick,
}: ImportOptionCardProps) => (
    <ButtonBase className={className} sx={styles.card} onClick={onClick}>
        <Box sx={styles.cardIcon}>{icon}</Box>
        <Box flex={1}>
            <Typography fontWeight={500}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">
                {description}
            </Typography>
        </Box>
        <ChevronRightIcon color="primary" />
    </ButtonBase>
);

export const OpenWizardCard = ({ onOpen }: { onOpen: () => void }) => {
    const { translate } = useTranslate();
    return (
        <ImportOptionCard
            className="btn-open-site-wizard"
            icon={<AutoFixHighIcon />}
            title={translate('site_wizard_open')}
            description={translate('site_wizard_open_desc')}
            onClick={onOpen}
        />
    );
};

// leaves the model's import for the full page and its loaders
export const OpenClassicImportCard = ({ onOpen }: { onOpen: () => void }) => {
    const { translate } = useTranslate();
    return (
        <ImportOptionCard
            className="btn-open-classic-import"
            icon={<TuneIcon />}
            title={translate('simplified_upload_classic')}
            description={translate('simplified_upload_classic_desc')}
            onClick={onOpen}
        />
    );
};
