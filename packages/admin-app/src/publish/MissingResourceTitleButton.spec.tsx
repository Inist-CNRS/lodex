import { MissingResourceTitleButtonComponent as MissingResourceTitleButton } from './MissingResourceTitleButton';
import { render } from '../test-utils';

describe('<MissingResourceTitleButton />', () => {
    it('should link to the syndication when the resource title is missing', () => {
        const screen = render(<MissingResourceTitleButton isMissing />);

        expect(
            screen.getByRole('link', {
                name: 'publish_resource_title_required',
            }),
        ).toHaveAttribute('href', '/display/search');
    });

    it('should render nothing otherwise', () => {
        const screen = render(<MissingResourceTitleButton isMissing={false} />);

        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });
});
