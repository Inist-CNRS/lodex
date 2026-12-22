import { Box, LinearProgress } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect, useHistory, useParams } from 'react-router-dom';
import { SCOPE_PAGE } from '@lodex/common';
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { FieldsEdit } from '../fields/FieldsEdit';
import { fromPublication } from '../selectors';
import { PageForm } from './PageForm';
import { useDeletePage, useGetPages, useSavePage } from './usePages';

export const EditPage = () => {
    const { pageId } = useParams<{ pageId: string }>();
    const history = useHistory();
    const dispatch = useDispatch();
    const { data: pages, isLoading, isFetching } = useGetPages();
    const isPublished = useSelector(fromPublication.hasPublishedDataset);
    const { mutate: save, isLoading: isSaving } = useSavePage(pageId);
    const { mutate: deletePage } = useDeletePage(pageId);

    const page = pages?.find(({ _id }) => _id === pageId);
    if (!page) {
        // a page just created may not be in the list yet
        return isLoading || isFetching ? (
            <LinearProgress />
        ) : (
            <Redirect to="/display/pages" />
        );
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <PageForm
                page={page}
                pages={pages ?? []}
                isSaving={isSaving}
                isPublished={isPublished}
                onSubmit={(values) => save(values)}
                onDelete={() =>
                    deletePage(undefined, {
                        onSuccess: () => {
                            // its fields are deleted too
                            dispatch(loadField());
                            history.push('/display/pages');
                        },
                    })
                }
            />
            <FieldsEdit filter={SCOPE_PAGE} pageId={pageId} />
        </Box>
    );
};
