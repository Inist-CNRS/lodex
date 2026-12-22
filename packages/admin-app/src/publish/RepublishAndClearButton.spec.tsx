import { fireEvent } from '@testing-library/react';

import { RepublishAndClearButtonComponent as RepublishAndClearButton } from './RepublishAndClearButton';
import { render } from '../test-utils';

// ClearDialog reaches the app entry (ace loader) through the field api
jest.mock('../api/field', () => ({}));

describe('<RepublishAndClearButton />', () => {
    it('republishes when a resource title exists', () => {
        const onPublish = jest.fn();
        const screen = render(
            <RepublishAndClearButton onPublish={onPublish} hasResourceTitle />,
        );

        fireEvent.click(screen.getByRole('button', { name: 'republish' }));

        expect(onPublish).toHaveBeenCalled();
    });

    it('does not republish without a resource title', () => {
        const onPublish = jest.fn();
        const screen = render(
            <RepublishAndClearButton
                onPublish={onPublish}
                hasResourceTitle={false}
            />,
        );

        const republish = screen.getByRole('button', { name: 'republish' });
        expect(republish).toBeDisabled();
        fireEvent.click(republish);
        expect(onPublish).not.toHaveBeenCalled();
    });

    it('keeps clearing the published data available without a resource title', () => {
        const screen = render(
            <RepublishAndClearButton
                onPublish={jest.fn()}
                hasResourceTitle={false}
            />,
        );

        fireEvent.click(screen.getByTestId('add-field-dropdown'));

        expect(
            screen.getByRole('menuitem', { name: 'clear_publish' }),
        ).toBeInTheDocument();
    });
});
