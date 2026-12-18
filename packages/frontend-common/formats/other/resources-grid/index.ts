import Component from './ResourcesGridView';
import AdminComponent, { defaultArgs } from './ResourcesGridAdmin';
import DefaultFormat from '../../utils/components/default-format';
import { displayedInfoFormatOptions } from '../resources-common/displayedInfo';

export default {
    ...DefaultFormat,
    Component,
    AdminComponent,
    defaultArgs,
    ...displayedInfoFormatOptions,
};
