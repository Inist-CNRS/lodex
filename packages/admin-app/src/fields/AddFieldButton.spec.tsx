import { shallow } from 'enzyme';
import { Button } from '@mui/material';

import { AddFieldButtonComponent as AddFieldButton } from './AddFieldButton';

describe('<AddFieldButton />', () => {
    it('should call onAddNewField with name prop as arg on click', () => {
        const onAddNewField = jest.fn();

        const wrapper = shallow(
            <AddFieldButton
                onAddNewField={onAddNewField}
                filter="page"
                pageId="p1"
                // @ts-expect-error TS2322
                name="foo"
                // @ts-expect-error TS7006
                p={{ t: (key) => key }}
            />,
        );

        expect(wrapper.find(Button).exists()).toBeTruthy();
        wrapper.find(Button).simulate('click');

        expect(onAddNewField).toHaveBeenCalledWith({
            scope: 'page',
            pageId: 'p1',
        });
    });
});
