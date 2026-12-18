import Component from './ResourcesAccordionView';
import AdminComponent, { defaultArgs } from './ResourcesAccordionAdmin';
import DefaultFormat from '../../utils/components/default-format';
import { displayedInfoFormatOptions } from '../resources-common/displayedInfo';

export default {
    ...DefaultFormat,
    Component,
    AdminComponent,
    defaultArgs,
    ...displayedInfoFormatOptions,
};
