import { connect } from 'react-redux';
import compose from 'recompose/compose';

import { SCOPE_DATASET } from '@lodex/common';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import PublicationExcerpt from './PublicationExcerpt';

const styles = {
    container: {
        position: 'relative',
        display: 'flex',
        overflowY: 'auto',
        maxHeight: 'calc(100vh - 100px - 76px - 72px)',
    },
    content: {
        overflow: 'auto',
    },
    button: {
        float: 'right',
        marginRight: '2rem',
    },
};

interface PublicationPreviewComponentProps {
    fields: unknown[];
    filter?: string;
}

// fields come from the publication loaded by DisplayRoute (withInitialData)
const PublicationPreviewComponent = ({
    fields,
    filter,
}: PublicationPreviewComponentProps) => {
    return (
        // @ts-expect-error TS2322
        <div style={styles.container} className="publication-preview">
            <PublicationExcerpt
                // @ts-expect-error TS2322
                onHeaderClick={null}
                fields={fields}
                // the home page has one value per field, not one per line
                singleLine={filter === SCOPE_DATASET}
            />
        </div>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state, { filter, subresourceId }) => ({
    fields: fromFields.getEditingFields(state, { filter, subresourceId }),
});

export default compose(connect(mapStateToProps))(
    // @ts-expect-error TS2345
    PublicationPreviewComponent,
);
