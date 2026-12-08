import { useContext } from 'react';
import { createPortal } from 'react-dom';
import { GraphContext } from './GraphContext';

export function GraphAction({ children, placement }: GraphActionProps) {
    const context = useContext(GraphContext);
    const container =
        (placement === 'title' && context?.titleActionContainer?.current) ||
        context?.portalContainer?.current;

    if (!container) {
        return null;
    }

    return createPortal(<>{children}</>, container);
}

export type GraphActionProps = {
    children: React.ReactNode;
    // 'title': next to the field title when the page has one
    placement?: 'title';
};
