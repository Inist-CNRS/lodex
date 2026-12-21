import Component from './ResourcesGridView';
import AdminComponent, { defaultArgs } from './ResourcesGridAdmin';
import DefaultFormat from '../../utils/components/default-format';
import { displayedInfoFormatOptions } from '../resources-common/displayedInfo';
import { similarityInitialArgs } from '../resources-common/similarity';

export default {
    ...DefaultFormat,
    Component,
    AdminComponent,
    defaultArgs,
    ...displayedInfoFormatOptions,
    initialArgs: {
        ...displayedInfoFormatOptions.initialArgs,
        ...similarityInitialArgs,
    },
};
