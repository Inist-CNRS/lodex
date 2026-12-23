import { useSelector } from 'react-redux';

import {
    fromCharacteristic,
    fromFields,
} from '@lodex/frontend-common/sharedSelectors';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type { State } from '../reducers';
import { fromDisplayConfig } from '../selectors';

/** The displayed fields of a page, or of the home, in the current language */
export const useRootFields = (pageId?: string) => {
    const fields = useSelector((state: State) =>
        pageId
            ? fromFields.getPageFields(state, pageId)
            : fromFields.getDatasetFields(state),
    );
    const characteristics = useSelector((state: State) =>
        fromCharacteristic.getRootCharacteristics(state, fields),
    );
    const isMultilingual = useSelector(fromDisplayConfig.isMultilingual);
    const { locale } = useTranslate();
    return characteristics.filter(
        ({ language }) => !isMultilingual || !language || language === locale,
    );
};
