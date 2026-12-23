import { connect } from 'react-redux';

import type { Field } from '@lodex/frontend-common/fields/types';
import { fromFields, fromI18n } from '@lodex/frontend-common/sharedSelectors';
import { fromDisplayConfig } from '../selectors';
import { FieldTiles } from './FieldTiles';

type PureGraphSummaryProps = {
    graphicFields: Field[];
    closeDrawer(): void;
    isMultilingual: boolean;
    locale: string;
};

const PureGraphSummary = ({
    graphicFields,
    closeDrawer,
    isMultilingual,
    locale,
}: PureGraphSummaryProps) => {
    const filteredGraphs = graphicFields.filter(
        (graph) =>
            !isMultilingual || !graph.language || graph.language === locale,
    );
    return (
        // the drawer has no margin of its own: the tiles keep off its edges
        <div style={{ padding: '0 20px' }}>
            <FieldTiles
                fields={filteredGraphs}
                getLink={(name) => `/graph/${name}`}
                onClick={closeDrawer}
            />
        </div>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    graphicFields: fromFields
        .getGraphicFields(state)
        .filter((f) => !!f.display),
    isMultilingual: fromDisplayConfig.isMultilingual(state),
    locale: fromI18n.getLocale(state),
});

export default connect(mapStateToProps)(PureGraphSummary);
