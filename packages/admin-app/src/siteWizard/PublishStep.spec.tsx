import { render } from '../test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PublishStep } from './PublishStep';

describe('PublishStep', () => {
    it('should check the review choice when autoPublish is false', () => {
        render(
            <PublishStep autoPublish={false} onAutoPublishChange={jest.fn()} />,
        );
        expect(
            screen.getByRole('radio', { name: 'site_wizard_publish_review' }),
        ).toBeChecked();
        expect(
            screen.getByRole('radio', { name: 'site_wizard_publish_auto' }),
        ).not.toBeChecked();
    });

    it('should call onAutoPublishChange with true when choosing the automatic publication', async () => {
        const onAutoPublishChange = jest.fn();
        render(
            <PublishStep
                autoPublish={false}
                onAutoPublishChange={onAutoPublishChange}
            />,
        );
        await userEvent.click(
            screen.getByRole('radio', { name: 'site_wizard_publish_auto' }),
        );
        expect(onAutoPublishChange).toHaveBeenCalledWith(true);
    });
});
