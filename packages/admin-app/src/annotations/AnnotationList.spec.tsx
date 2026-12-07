import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { render } from '../test-utils';
import { AnnotationList } from './AnnotationList';
import { useGetAnnotations } from './hooks/useGetAnnotations';

jest.mock('./hooks/useGetAnnotations');

const answer = (value: object) =>
    jest.mocked(useGetAnnotations).mockReturnValue({
        isLoading: false,
        isFetching: false,
        error: null,
        ...value,
    } as unknown as ReturnType<typeof useGetAnnotations>);

const renderList = () =>
    render(
        <MemoryRouter>
            <AnnotationList />
        </MemoryRouter>,
    );

describe('AnnotationList', () => {
    it('shows the loading bar, not the empty state, until the first answer', () => {
        // react-query 4 has no isPending
        answer({ isLoading: true, isFetching: true, data: undefined });
        renderList();

        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(
            screen.queryByText('annotations_empty_title'),
        ).not.toBeInTheDocument();
    });

    it('explains annotations when there is none', () => {
        answer({ data: { data: [], fullTotal: 0 } });
        renderList();

        expect(
            screen.getByRole('heading', { level: 1, name: 'annotations' }),
        ).toBeInTheDocument();
        expect(screen.getByText('annotations_empty_title')).toBeInTheDocument();
        expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });

    it('lists the annotations with their status', () => {
        answer({
            data: {
                fullTotal: 1,
                data: [
                    {
                        _id: 'a1',
                        resourceUri: '/',
                        kind: 'comment',
                        authorName: 'John Doe',
                        status: 'ongoing',
                        createdAt: '2025-02-14',
                        field: { label: 'Title', name: 'abcd' },
                    },
                ],
            },
        });
        renderList();

        expect(screen.getByRole('grid')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(
            screen.getByText('annotation_status_ongoing'),
        ).toBeInTheDocument();
    });

    it('says when the annotations cannot be loaded', () => {
        answer({ error: new Error('down') });
        jest.spyOn(console, 'error').mockImplementation(() => {});
        renderList();

        expect(screen.getByRole('alert')).toHaveTextContent(
            'annotation_query_error',
        );
    });
});
