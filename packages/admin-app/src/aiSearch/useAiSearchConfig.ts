import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    AI_SEARCH_MENU_ITEM,
    AI_SEARCH_MENU_ROLE,
    isVectorPrecomputed,
    toast,
    type AiSearchConfig,
} from '@lodex/common';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { getLoadPrecomputedRequest } from '@lodex/frontend-common/user/reducer';
import { getUserSessionStorageInfo } from '@lodex/frontend-common/getUserSessionStorageInfo';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { getConfigTenant, updateConfigTenant } from '../api/configTenant';
import { useGetConfigTenant } from '../configTenant/useGetConfigTenant';

const CONFIG_KEY = ['get-config-tenant'];

type MenuItem = { role?: string; position?: string };

const getPrecomputedList = () => {
    const { token } = getUserSessionStorageInfo();
    return fetch(getLoadPrecomputedRequest({ token }));
};

const addAiSearchMenuItem = (menu: MenuItem[] = []): MenuItem[] => {
    if (menu.some((item) => item.role === AI_SEARCH_MENU_ROLE)) {
        return menu;
    }
    const advancedIndex = menu.findIndex(
        (item) => item.position === 'advanced' || item.role === 'advanced',
    );
    const index = advancedIndex === -1 ? menu.length : advancedIndex;
    return [...menu.slice(0, index), AI_SEARCH_MENU_ITEM, ...menu.slice(index)];
};

export function useAiSearchConfig() {
    const { translate } = useTranslate();
    const queryClient = useQueryClient();

    const configQuery = useGetConfigTenant();

    const precomputedQuery = useQuery({
        queryKey: ['ai-search-precomputed-list'],
        queryFn: async () => {
            const { response, error } = await getPrecomputedList();
            if (error) {
                throw error;
            }
            return response as { name: string; webServiceUrl?: string }[];
        },
    });

    const mutation = useMutation({
        // the settings changed: the others are kept as stored
        mutationFn: async (change: Partial<AiSearchConfig>) => {
            // re-read the stored config: the PUT replaces the whole document
            const { response: stored, error: readError } =
                await getConfigTenant();
            if (readError) {
                throw readError;
            }
            const wasEnabled = !!stored.aiSearch?.enabled;
            const next: AiSearchConfig = {
                enabled: false,
                precomputedName: null,
                ...stored.aiSearch,
                ...change,
            };
            // per language: the other one may have been saved meanwhile
            if (change.description) {
                next.description = {
                    ...stored.aiSearch?.description,
                    ...change.description,
                };
            }
            const updated = { ...stored, aiSearch: next };
            // the menu item is only added when the AI search is turned on
            if (next.enabled && !wasEnabled) {
                updated.front = {
                    ...stored.front,
                    menu: addAiSearchMenuItem(stored.front?.menu),
                };
            }
            const { response, error } = await updateConfigTenant(updated);
            if (error) {
                throw error;
            }
            return response;
        },
        onSuccess: (data) => {
            queryClient.setQueryData(CONFIG_KEY, data);
            toast(translate('ai_search_saved'), { type: 'success' });
        },
        onError: () => {
            toast(translate('ai_search_save_error'), { type: 'error' });
        },
    });

    return {
        config: configQuery.data?.aiSearch as AiSearchConfig | undefined,
        isLoading: configQuery.isLoading || precomputedQuery.isLoading,
        // the routine can only search the result of the vectors script
        precomputedNames: (precomputedQuery.data || [])
            .filter(isVectorPrecomputed)
            .map(({ name }) => name),
        // mutate never throws: a failure is reported by onError
        save: mutation.mutate,
        isSaving: mutation.isLoading,
    };
}
