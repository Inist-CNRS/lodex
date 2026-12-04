import { type AnnotationStatus } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { Chip, type ChipProps } from '@mui/material';

const colorByStatus: Record<AnnotationStatus, ChipProps['color']> = {
    to_review: 'default',
    ongoing: 'info',
    validated: 'success',
    rejected: 'error',
    parking: 'default',
};

// Status of an annotation, as small as the other admin chips (the public
// site keeps its own, in frontend-common)
export const AnnotationStatusChip = ({
    status,
}: {
    status?: AnnotationStatus;
}) => {
    const { translate } = useTranslate();
    if (!status || !(status in colorByStatus)) {
        return null;
    }
    return (
        <Chip
            component="span"
            size="small"
            color={colorByStatus[status]}
            label={translate(`annotation_status_${status}`)}
            sx={
                status === 'parking'
                    ? { backgroundColor: 'grey.900', color: 'common.white' }
                    : undefined
            }
        />
    );
};
