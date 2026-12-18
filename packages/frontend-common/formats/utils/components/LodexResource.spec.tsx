import { shallow } from 'enzyme';
// @ts-expect-error TS7016
import { StyleSheetTestUtils } from 'aphrodite';

import { MemoryRouter } from 'react-router';
import { render, screen } from '@testing-library/react';
import { TestI18N } from '../../../i18n/I18NContext';
import LodexResource from './LodexResource';
import Link from '../../../components/Link';

describe('LodexResource', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());

    it('should render Link with to=id if id is of type uid', () => {
        const wrapper = shallow(
            <LodexResource
                id="uid:/id"
                url="http://localhost:3000/uid:/id"
                title="title"
                summary="summary"
            />,
        );

        const link = wrapper.find(Link);

        expect(link.prop('to')).toBe('/uid:/id');
    });

    it('should render Link with to=id if id is of type ark', () => {
        const wrapper = shallow(
            <LodexResource
                id="ark:/id"
                url="http://localhost:3000/ark:/uid"
                title="title"
                summary="summary"
            />,
        );

        const link = wrapper.find(Link);

        expect(link.prop('to')).toBe('/ark:/id');
    });

    it('should render a with href=url if id is not local', () => {
        const wrapper = shallow(
            <LodexResource
                id="id"
                url="http://otherSiteUrl"
                title="title"
                summary="summary"
            />,
        );

        const link = wrapper.find(Link);

        expect(link.prop('href')).toBe('http://otherSiteUrl');
    });

    afterEach(() => StyleSheetTestUtils.clearBufferAndResumeStyleInjection());

    it('renders the footer after the summary', () => {
        render(
            <TestI18N locale="fr">
                <MemoryRouter>
                    <LodexResource
                        id="uid:/id"
                        url="http://localhost:3000/uid:/id"
                        title="title"
                        summary="summary"
                        footer={<span>the footer</span>}
                    />
                </MemoryRouter>
            </TestI18N>,
        );
        expect(screen.getByText('the footer')).toBeInTheDocument();
    });
    const renderResource = (props: object) =>
        render(
            <TestI18N locale="fr">
                <MemoryRouter>
                    <LodexResource
                        id="uid:/id"
                        url="http://localhost:3000/uid:/id"
                        title="title"
                        summary="summary"
                        {...props}
                    />
                </MemoryRouter>
            </TestI18N>,
        );

    it('renders the subtitle and the details', () => {
        const { container } = renderResource({
            subtitle: 'the subtitle',
            detail1: 'the detail 1',
            detail2: 'the detail 2',
        });
        expect(screen.getByText('the subtitle')).toHaveClass(
            'lodex-resource-subtitle',
        );
        expect(screen.getByText('the detail 1')).toHaveClass(
            'lodex-resource-detail1',
        );
        expect(screen.getByText('the detail 2')).toHaveClass(
            'lodex-resource-detail2',
        );
        expect(
            container.querySelector('.lodex-resource-details'),
        ).toBeInTheDocument();
    });

    it('renders no details block without details', () => {
        const { container } = renderResource({});
        expect(
            container.querySelector('.lodex-resource-details'),
        ).not.toBeInTheDocument();
        expect(
            container.querySelector('.lodex-resource-subtitle'),
        ).not.toBeInTheDocument();
    });

    it('renders a single link with openInNewTab', () => {
        renderResource({ openInNewTab: true });
        const links = screen.getAllByRole('link');
        expect(links).toHaveLength(1);
        expect(links[0]).toHaveAttribute('target', '_blank');
        expect(screen.queryByTitle('new_tab_label')).not.toBeInTheDocument();
    });

    // jsdom drops -webkit-line-clamp: the count is tested in lines.spec.ts
    it('cuts nothing without lines, as the "Lodex resource" format', () => {
        renderResource({});
        expect(screen.getByText('title')).not.toHaveStyle({
            display: '-webkit-box',
        });
        expect(screen.getByText('summary')).not.toHaveStyle({
            display: '-webkit-box',
        });
    });

    it('cuts the information given lines', () => {
        renderResource({ lines: { title: 1, summary: 0 } });
        expect(screen.getByText('title')).toHaveStyle({
            display: '-webkit-box',
        });
        expect(screen.getByText('summary')).not.toHaveStyle({
            display: '-webkit-box',
        });
    });

    it('wraps the footer to pin it at the bottom', () => {
        renderResource({ footer: <span>degree</span> });
        expect(screen.getByText('degree').parentElement).toHaveAttribute(
            'data-resource-footer',
        );
    });
});
