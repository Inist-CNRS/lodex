import { connect } from 'react-redux';

import Excerpt from '../Excerpt';
import { fromPublicationPreview } from '../../selectors';

// @ts-expect-error TS7006
const mapStateToProps = (state, { fields, singleLine }) => {
    const lines = fromPublicationPreview.getPublicationPreview(state);
    return {
        // the publication computes the home fields once, on the last line
        lines: singleLine ? lines.slice(-1) : lines,
        columns: fields,
    };
};

export default connect(mapStateToProps)(Excerpt);
