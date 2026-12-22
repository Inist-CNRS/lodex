import { useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { fromPublication } from '../selectors';
import { PageForm } from './PageForm';
import { useGetPages, useSavePage } from './usePages';

export const AddPage = () => {
    const history = useHistory();
    const { data: pages = [] } = useGetPages();
    const isPublished = useSelector(fromPublication.hasPublishedDataset);
    const { mutate: save, isLoading: isSaving } = useSavePage();

    return (
        <PageForm
            pages={pages}
            isSaving={isSaving}
            isPublished={isPublished}
            onSubmit={(page) =>
                save(page, {
                    onSuccess: ({ _id }) =>
                        history.push(`/display/pages/${_id}`),
                })
            }
        />
    );
};
