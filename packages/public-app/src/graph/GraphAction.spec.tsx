import { render, screen } from '@testing-library/react';
import { useRef } from 'react';

import { GraphAction } from './GraphAction';
import { GraphContextProvider } from './GraphContext';

const Page = ({
    withTitle,
    placement,
}: {
    withTitle: boolean;
    placement?: 'title';
}) => {
    const portalContainer = useRef<HTMLDivElement | null>(null);
    const titleActionContainer = useRef<HTMLSpanElement | null>(null);
    return (
        <>
            <span data-testid="title" ref={titleActionContainer} />
            <div data-testid="actions" ref={portalContainer} />
            <GraphContextProvider
                portalContainer={portalContainer}
                titleActionContainer={
                    withTitle ? titleActionContainer : undefined
                }
            >
                <GraphAction placement={placement}>
                    <button>action</button>
                </GraphAction>
            </GraphContextProvider>
        </>
    );
};

describe('GraphAction', () => {
    // The portal targets are only set after the first render
    const renderTwice = (props: Parameters<typeof Page>[0]) => {
        const { rerender } = render(<Page {...props} />);
        rerender(<Page {...props} />);
    };

    it('renders in the actions container by default', () => {
        renderTwice({ withTitle: true });
        expect(screen.getByTestId('actions')).toContainElement(
            screen.getByRole('button'),
        );
    });

    it('renders next to the title with placement title', () => {
        renderTwice({ withTitle: true, placement: 'title' });
        expect(screen.getByTestId('title')).toContainElement(
            screen.getByRole('button'),
        );
    });

    it('falls back to the actions container without title container', () => {
        renderTwice({ withTitle: false, placement: 'title' });
        expect(screen.getByTestId('actions')).toContainElement(
            screen.getByRole('button'),
        );
    });
});
