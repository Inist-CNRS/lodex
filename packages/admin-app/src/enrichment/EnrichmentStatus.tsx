import type { TaskStatusType } from '@lodex/common';
import { connect } from 'react-redux';
import type { State } from '../reducers';
import { fromEnrichments } from '../selectors';
import { StatusChip } from '../ui';

type EnrichmentStatusProps = {
    status?: TaskStatusType | '';
};

export const EnrichmentStatus = ({ status }: EnrichmentStatusProps) => (
    <StatusChip status={status} />
);

const mapStateToProps = (
    state: State,
    { id }: { id: string },
): EnrichmentStatusProps => ({
    status: fromEnrichments.enrichments(state).find(({ _id }) => _id === id)
        ?.status as TaskStatusType | '',
});

export default connect(mapStateToProps)(EnrichmentStatus);
