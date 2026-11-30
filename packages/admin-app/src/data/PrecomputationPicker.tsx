import {
    Box,
    Button,
    ButtonBase,
    Chip,
    CircularProgress,
    Typography,
} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import MediationIcon from '@mui/icons-material/Mediation';
import { Link } from 'react-router-dom';
import { TaskStatus, type TaskStatusType } from '@lodex/common';
import { labelByStatus } from '@lodex/common/src/taskStatusType';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

const styles = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 1,
        paddingX: 2,
        paddingY: 6,
    },
    // the icon of the precomputed page in the sidebar
    icon: {
        display: 'grid',
        placeItems: 'center',
        width: 64,
        height: 64,
        marginBottom: 1,
        borderRadius: '50%',
        color: 'primary.main',
        bgcolor: 'action.hover',
        '& svg': { fontSize: 32 },
    },
    list: {
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        width: '100%',
        maxWidth: 560,
        marginTop: 3,
    },
    // as the wizard card of the import page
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
        '&.Mui-disabled': { opacity: 0.6 },
    },
};

type Precomputation = {
    id: string;
    name: string;
    status: TaskStatusType | undefined | '';
};

// the precomputed tab before a choice: the precomputations to pick from, only
// the finished ones having results to show
export const PrecomputationPicker = ({
    isLoading,
    precomputations,
    onSelect,
}: {
    isLoading: boolean;
    precomputations: Precomputation[];
    onSelect: (id: string) => void;
}) => {
    const { translate } = useTranslate();
    const hasPrecomputations = precomputations.length > 0;
    // the list is empty until loaded: not a lack of precomputation
    if (isLoading) {
        return (
            <Box sx={styles.container}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box sx={styles.container}>
            <Box sx={styles.icon}>
                <MediationIcon />
            </Box>
            <Typography variant="h6" component="h2">
                {translate(
                    hasPrecomputations
                        ? 'select_precomputed_data'
                        : 'no_precomputed_data',
                )}
            </Typography>
            <Typography color="text.secondary">
                {translate(
                    hasPrecomputations
                        ? 'select_precomputed_data_desc'
                        : 'no_precomputed_data_desc',
                )}
            </Typography>
            {hasPrecomputations ? (
                <Box sx={styles.list}>
                    {precomputations.map(({ id, name, status }) => {
                        const isFinished = status === TaskStatus.FINISHED;
                        return (
                            <ButtonBase
                                key={id}
                                sx={styles.card}
                                disabled={!isFinished}
                                onClick={() => onSelect(id)}
                            >
                                <Typography flex={1} fontWeight={500}>
                                    {name}
                                </Typography>
                                <Chip
                                    size="small"
                                    color={isFinished ? 'success' : 'default'}
                                    variant="outlined"
                                    label={translate(
                                        labelByStatus[status ?? ''],
                                    )}
                                />
                                <ChevronRightIcon
                                    color={isFinished ? 'primary' : 'disabled'}
                                />
                            </ButtonBase>
                        );
                    })}
                </Box>
            ) : (
                <Button
                    component={Link}
                    to="/data/precomputed"
                    variant="outlined"
                    sx={{ marginTop: 2 }}
                >
                    {translate('precomputed')}
                </Button>
            )}
        </Box>
    );
};
