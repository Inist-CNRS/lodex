import { shallow } from 'enzyme';

import { FieldsEditComponent as FieldsEdit } from './FieldsEdit';
import { FieldGrid } from './FieldGrid';
import { FieldVisibilityButtons } from './FieldVisibilityButtons';
import PublicationPreview from '../preview/publication/PublicationPreview';
import { SCOPE_DOCUMENT } from '@lodex/common';
import FieldAddDropdownButton from './FieldAddDropdownButton';

jest.mock('../api/field', () => ({
    duplicateField: jest.fn(),
}));

describe('<FieldsEdit />', () => {
    it('should display page tab (FieldGrid) per default', () => {
        const wrapper = shallow(
            <FieldsEdit
                showAddFromColumn={false}
                fields={[]}
                // @ts-expect-error TS2322
                filter={{}}
                p={{ t: () => {} }}
            />,
        );

        expect(wrapper.find(FieldGrid).exists()).toBeTruthy();
    });

    it('passes the existing field selection to the visibility actions', () => {
        const wrapper = shallow(
            <FieldsEdit
                showAddFromColumn={false}
                hideAddColumns={() => {}}
                filter={SCOPE_DOCUMENT}
            />,
        );

        expect(
            wrapper.find(FieldVisibilityButtons).prop('selectedFields'),
        ).toEqual([]);

        const toggle = wrapper.find(FieldGrid).prop('toggleSelectedField') as (
            fieldName: string,
        ) => void;
        toggle('title');
        toggle('year');

        expect(
            wrapper.find(FieldVisibilityButtons).prop('selectedFields'),
        ).toEqual(['title', 'year']);
    });

    it('should display published tab (PublicationPreview) with published defaultTab prop', () => {
        const wrapper = shallow(
            <FieldsEdit
                showAddFromColumn={false}
                fields={[]}
                filter={SCOPE_DOCUMENT}
                // @ts-expect-error TS2322
                addFieldButton={null}
                defaultTab="published"
                p={{ t: () => {} }}
            />,
        );

        expect(wrapper.find(PublicationPreview).exists()).toBeTruthy();
    });

    it('should display FieldAddDropdownButton in page tab if filter === SCOPE_DOCUMENT', () => {
        const wrapper = shallow(
            <FieldsEdit
                showAddFromColumn={false}
                // @ts-expect-error TS2322
                fields={[]}
                filter={SCOPE_DOCUMENT}
                defaultTab="page"
                p={{ t: () => {} }}
            />,
        );

        expect(wrapper.find(FieldAddDropdownButton).exists()).toBeTruthy();
    });

    it('should display FieldGridComponent before statistic', () => {
        const wrapper = shallow(
            <FieldsEdit
                showAddFromColumn={true}
                // @ts-expect-error TS2322
                fields={[]}
                filter={SCOPE_DOCUMENT}
                defaultTab="page"
                p={{ t: () => {} }}
            />,
        );

        expect(
            wrapper.find(
                'Connect(FieldGridComponent) + Connect(StatisticsComponent)',
            ),
        ).toHaveLength(1);
    });

    it('should display Statistics after PublicationPreview', () => {
        const wrapper = shallow(
            <FieldsEdit
                showAddFromColumn={false}
                // @ts-expect-error TS2322
                fields={[]}
                filter={SCOPE_DOCUMENT}
                defaultTab="published"
                p={{ t: () => {} }}
            />,
        );

        expect(
            wrapper.find(
                'Connect(PublicationPreviewComponent) + Connect(StatisticsComponent)',
            ),
        ).toHaveLength(1);
    });
});
