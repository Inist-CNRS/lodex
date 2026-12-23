import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast, type Page } from '@lodex/common';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { getUserSessionStorageInfo } from '@lodex/frontend-common/getUserSessionStorageInfo';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { getRequest } from '@lodex/frontend-common/user/reducer';
import { useDispatch } from 'react-redux';
import { useHistory } from 'react-router-dom';

export const PAGES_KEY = ['pages'];

export type PageData = Omit<Page, '_id'>;

const useCallPagesApi = () => {
    const history = useHistory();
    return async (
        path = '',
        config: { method?: string; body?: object } = {},
    ) => {
        const { token } = getUserSessionStorageInfo();
        const { response, error } = await fetch(
            getRequest({ token }, { url: `/api/page${path}`, ...config }),
        );
        if (error) {
            if (error.code === 401) {
                history.push('/login');
            }
            throw error;
        }
        return response;
    };
};

export const useGetPages = () => {
    const callApi = useCallPagesApi();
    return useQuery<Page[]>({
        queryKey: PAGES_KEY,
        queryFn: () => callApi(),
    });
};

// The API answers with a translation key when it refuses a page
const getErrorKey = (error: unknown, fallback: string) => {
    const message = (error as Error)?.message;
    return message?.startsWith('page_') ? message : fallback;
};

export const useSavePage = (id?: string) => {
    const callApi = useCallPagesApi();
    const queryClient = useQueryClient();
    const { translate } = useTranslate();

    return useMutation({
        mutationFn: (page: PageData): Promise<Page> =>
            id
                ? callApi(`/${id}`, { method: 'PUT', body: page })
                : callApi('', { method: 'POST', body: page }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: PAGES_KEY });
            toast(translate('page_saved'), { type: 'success' });
        },
        onError: (error) => {
            toast(translate(getErrorKey(error, 'page_save_error')), {
                type: 'error',
            });
        },
    });
};

export const useDeletePage = (id: string) => {
    const callApi = useCallPagesApi();
    const queryClient = useQueryClient();
    const { translate } = useTranslate();

    return useMutation({
        mutationFn: () => callApi(`/${id}`, { method: 'DELETE' }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: PAGES_KEY });
            toast(translate('page_deleted'), { type: 'success' });
        },
        onError: (error) => {
            toast(translate(getErrorKey(error, 'page_delete_error')), {
                type: 'error',
            });
        },
    });
};

export const useDuplicatePage = () => {
    const callApi = useCallPagesApi();
    const queryClient = useQueryClient();
    const { translate } = useTranslate();
    const history = useHistory();
    const dispatch = useDispatch();

    return useMutation({
        mutationFn: ({ _id, name }: Page): Promise<Page> =>
            callApi(`/${_id}/duplicate`, {
                method: 'POST',
                body: { name: translate('page_copy_name', { name }) },
            }),
        onSuccess: async (page) => {
            await queryClient.invalidateQueries({ queryKey: PAGES_KEY });
            // the fields of the copy: the admin loaded the fields at startup
            dispatch(loadField());
            toast(translate('page_duplicated'), { type: 'success' });
            history.push(`/display/pages/${page._id}`);
        },
        onError: (error) => {
            toast(translate(getErrorKey(error, 'page_duplicate_error')), {
                type: 'error',
            });
        },
    });
};
