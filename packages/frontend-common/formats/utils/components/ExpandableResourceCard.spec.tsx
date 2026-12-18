import { MemoryRouter } from 'react-router-dom';
// @ts-expect-error TS7016
import { StyleSheetServer, StyleSheetTestUtils } from 'aphrodite';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestI18N } from '../../../i18n/I18NContext';
import ExpandableResourceCard from './ExpandableResourceCard';

const setup = (
    props: Partial<Parameters<typeof ExpandableResourceCard>[0]> = {},
) =>
    render(
        <TestI18N>
            <MemoryRouter>
                <ExpandableResourceCard
                    to="/uid:/1"
                    title="T"
                    description="D"
                    {...props}
                />
            </MemoryRouter>
        </TestI18N>,
    );

describe('ExpandableResourceCard', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());

    it('renders the link as root with the search classes', () => {
        const { container } = setup();
        const link = container.firstChild as HTMLElement;
        expect(link.tagName).toBe('A');
        expect(link).toHaveClass('search-result-link');
        expect(link.firstChild).toHaveClass('search-result');
        expect(screen.getByText('T')).toHaveClass('search-result-title');
        expect(screen.getByText('D')).toHaveClass('search-result-description');
    });

    it('expands on the arrow without calling onClick', async () => {
        const onClick = jest.fn();
        setup({ onClick });
        const arrow = screen.getByRole('button', { expanded: false });
        await userEvent.click(arrow);
        expect(
            screen.getByRole('button', { expanded: true }),
        ).toBeInTheDocument();
        expect(onClick).not.toHaveBeenCalled();
    });

    it('unfolds from the keyboard without following the link', async () => {
        const onClick = jest.fn();
        setup({ onClick });
        await userEvent.tab();
        expect(screen.getByRole('link')).toHaveFocus();
        await userEvent.tab();
        const arrow = screen.getByRole('button', {
            name: 'resource_card_expand',
        });
        expect(arrow).toHaveFocus();

        await userEvent.keyboard('{Enter}');
        expect(
            screen.getByRole('button', {
                expanded: true,
                name: 'resource_card_collapse',
            }),
        ).toHaveFocus();

        await userEvent.keyboard(' ');
        expect(
            screen.getByRole('button', { expanded: false }),
        ).toBeInTheDocument();
        expect(onClick).not.toHaveBeenCalled();
    });

    it('names the link after the title only', () => {
        setup();
        expect(screen.getByRole('link', { name: 'T' })).toBeInTheDocument();
    });

    it('toggles once when the key is held down', () => {
        setup();
        const arrow = screen.getByRole('button');
        fireEvent.keyDown(arrow, { key: 'Enter' });
        fireEvent.keyDown(arrow, { key: 'Enter', repeat: true });
        expect(
            screen.getByRole('button', { expanded: true }),
        ).toBeInTheDocument();
    });

    it('calls onClick when the card is clicked', async () => {
        const onClick = jest.fn();
        setup({ onClick });
        await userEvent.click(screen.getByText('T'));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('passes the lines to the slots, no limit once unfolded', async () => {
        setup({
            lines: { details: 2 },
            afterDescription: (lines) => <span>details {lines.details}</span>,
        });
        expect(screen.getByText('details 2')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button'));
        expect(screen.getByText('details 0')).toBeInTheDocument();
    });

    // jsdom drops -webkit-line-clamp: the count is tested in lines.spec.ts
    it('clamps the title, not a description without limit', async () => {
        setup({ lines: { title: 2, summary: 0 } });
        expect(screen.getByText('T')).toHaveStyle({ display: '-webkit-box' });
        expect(screen.getByText('D')).not.toHaveStyle({
            display: '-webkit-box',
        });
        await userEvent.click(screen.getByRole('button'));
        expect(screen.getByText('T')).not.toHaveStyle({
            display: '-webkit-box',
        });
    });

    it('opens in a new tab', () => {
        const { container } = setup({
            to: undefined,
            href: 'http://x',
            target: '_blank',
        });
        const link = container.firstChild as HTMLElement;
        expect(link).toHaveAttribute('href', 'http://x');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('renders no title or description box when they are missing', () => {
        const { container } = setup({
            title: undefined,
            description: undefined,
        });
        expect(
            container.querySelector('.search-result-title'),
        ).not.toBeInTheDocument();
        expect(
            container.querySelector('.search-result-description'),
        ).not.toBeInTheDocument();
    });

    it('highlights a visited link with the visited color only', () => {
        const { css } = StyleSheetServer.renderStatic(() =>
            setup({ visited: true }),
        );

        const link = screen.getByRole('link');
        expect(link).toHaveClass('search-result-link');
        expect(link).toHaveClass('search-result-activeLink');
        expect(css.content).toMatch(/\.activeLink_\w+\{/);
        expect(css.content).not.toContain('color:black !important');
    });

    it('keeps a long unbroken title inside the card when a theme makes the link a flex row', () => {
        const { css } = StyleSheetServer.renderStatic(() => setup());

        const containerRule = css.content.match(/\.container_\w+\{[^}]*\}/);
        expect(containerRule?.[0]).toContain('min-width:0');
        expect(containerRule?.[0]).toContain('overflow-wrap:anywhere');
    });

    it('does not highlight a link that was not visited', () => {
        setup();
        expect(screen.getByRole('link')).not.toHaveClass(
            'search-result-activeLink',
        );
    });

    it('shows an action outside the link', async () => {
        const onAction = jest.fn();
        setup({ action: <button onClick={onAction}>act</button> });
        const button = screen.getByRole('button', { name: 'act' });
        expect(screen.getByRole('link')).not.toContainElement(button);
        await userEvent.click(button);
        expect(onAction).toHaveBeenCalled();
    });

    it('shows the action in place of the unfold arrow', () => {
        setup({ action: <button>act</button> });
        expect(
            screen.queryByRole('button', { name: 'resource_card_expand' }),
        ).toBeNull();
    });
});
