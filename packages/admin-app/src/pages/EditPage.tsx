import { Box, LinearProgress } from '@mui/material';
import { useSelector } from 'react-redux';
import { Redirect, useHistory, useParams } from 'react-router-dom';
import { fromPublication } from '../selectors';
import { PageForm } from './PageForm';
import { useDeletePage, useGetPages, useSavePage } from './usePages';

export const EditPage = () => {
    const { pageId } = useParams<{ pageId: string }>();
    const history = useHistory();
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
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <PageForm
                page={page}
                pages={pages ?? []}
                isSaving={isSaving}
                isPublished={isPublished}
                onSubmit={(values) => save(values)}
                onDelete={() =>
                    deletePage(undefined, {
                        onSuccess: () => history.push('/display/pages'),
                    })
                }
            />
        </Box>
    );
};
