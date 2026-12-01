import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { getFieldForSpecificScope } from '@lodex/common';

import { fromFields } from '../../../sharedSelectors';
import type { Field } from '../../../fields/types';

// The resource fields the admin can choose to display, sorted by label. Reads
// the field list the store already holds (no new redux state).
export const useCollectionFields = (): Field[] => {
    const fields = useSelector(fromFields.getFields) as Field[];
    return useMemo(
        () =>
            [...getFieldForSpecificScope(fields, 'collection')].sort(
                (a: Field, b: Field) =>
                    String(a.label).localeCompare(String(b.label)),
            ),
        [fields],
    );
};
