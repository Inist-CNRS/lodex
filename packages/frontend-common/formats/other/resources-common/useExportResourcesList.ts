import { useStore } from 'react-redux';
import { useLocation } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import {
    MAX_EXPORTED_RESOURCES,
    SCOPE_DATASET,
    SCOPE_GRAPHIC,
    toast,
} from '@lodex/common';

import fetch from '../../../fetch/fetch';
import downloadFile from '../../../utils/downloadFile';
import { getUserSessionStorageInfo } from '../../../getUserSessionStorageInfo';
import { useTranslate } from '../../../i18n/I18NContext';
import { fromCharacteristic, fromFields } from '../../../sharedSelectors';
import type { SharedState } from '../../../sharedReducers';
import { getRequest } from '../../../user/reducer';
import { fromDataset } from '../../../../public-app/src/dataset';
import {
    getFacetedFormatDataUrl,
    getFormatDataUrl,
} from '../../formatDataRequest';
import { isHomePage } from '../../injectData';
import { getResourcesLimit } from './resourcesLimit';
import { hasSimilarity } from './useResourcesPagination';
import type { Resource, ResourcesField, SourceResource } from './types';

// The public site keeps its facets and its search in `dataset`; the admin
// preview has none.
type State = SharedState & { dataset?: any };

type ExportedField = ResourcesField & { name: string };

type UseExportResourcesListArgs = {
    field: ExportedField;
    resource?: SourceResource;
    data: Resource[];
    total?: number;
    allowToLoadMore?: boolean;
    maxResources?: unknown;
};

const LABEL_KEYS = {
    instance: 'resources_export_column_instance',
    instanceLink: 'resources_export_column_instance_link',
    resource: 'resources_export_column_resource',
    resourceLink: 'resources_export_column_resource_link',
    exportDate: 'resources_export_column_export_date',
    similarity: 'resources_export_column_similarity',
};

// Same request as the saga, up to MAX_EXPORTED_RESOURCES: off the home page, a
// dataset or graphic field loads its characteristic filtered by the facets
// and the search.
const fetchWholeList = async ({
    state,
    field,
    resource,
    total,
    withFacets,
    token,
}: {
    state: State;
    field: ExportedField;
    resource?: SourceResource;
    total: number;
    withFacets: boolean;
    token: string;
}): Promise<Resource[]> => {
    const params = fromFields.getGraphFieldParamsByName(
        state,
        field.name,
    ) as Record<string, unknown>;
    const filter = { maxSize: Math.min(total, MAX_EXPORTED_RESOURCES) };
    const dataset = state.dataset;
    const request = withFacets
        ? getFacetedFormatDataUrl({
              field,
              value: fromCharacteristic.getCharacteristicByName(
                  state,
                  field.name,
              ),
              params,
              filter,
              appliedFacets: dataset
                  ? fromDataset.getAppliedFacets(dataset)
                  : undefined,
              invertedFacets: dataset
                  ? fromDataset.getInvertedFacetKeys(dataset)
                  : [],
              match: dataset ? fromDataset.getFilter(dataset) : undefined,
          })
        : getFormatDataUrl({
              field,
              value: resource?.[field.name],
              params,
              filter,
              uri: resource?.uri,
              withUri: true,
          });
    if (!request) {
        throw new Error('bad value');
    }
    const { response, error } = await fetch(
        getRequest(
            { token },
            {
                method: 'GET',
                url: `${request.url}?${request.queryString}`,
            },
        ),
    );
    if (error) {
        throw error;
    }
    // The routines answer { total, items }
    return response?.items ?? [];
};

const postExport = async ({
    exportID,
    body,
    token,
}: {
    exportID: string;
    body: Record<string, unknown>;
    token: string;
}) => {
    const { response, filename, error } = await fetch(
        getRequest(
            { token },
            {
                method: 'POST',
                url: `/api/export/resources/${exportID}`,
                body,
            },
        ),
        'blob',
    );
    if (error) {
        throw error;
    }
    // fetch answers { response: null } on a 204: nothing was exported
    if (!response || response.size === 0) {
        throw new NothingToExportError();
    }

    await downloadFile(response, String(filename));
};

// Nothing of the list can be exported, e.g. a list of subresources: they are
// not exported, so the API answers 204.
class NothingToExportError extends Error {}

export const useExportResourcesList = ({
    field,
    resource,
    data,
    total,
    allowToLoadMore,
    maxResources,
}: UseExportResourcesListArgs) => {
    const { translate } = useTranslate();
    const store = useStore<State>();
    const location = useLocation();
    const isDatasetField =
        field.scope === SCOPE_DATASET || field.scope === SCOPE_GRAPHIC;

    const mutation = useMutation({
        mutationFn: async (exportID: string) => {
            const { token } = getUserSessionStorageInfo();

            const isSimilarityMode = data.some(hasSimilarity);
            // what "More results" can reach: the maximum number of resources
            // applies to the export too
            const limit = getResourcesLimit({
                total,
                received: data.length,
                maxResources,
                isSimilarityMode,
                allowToLoadMore: !!allowToLoadMore,
            });
            const needsFetch =
                !isSimilarityMode && !!allowToLoadMore && data.length < limit;
            const items = needsFetch
                ? await fetchWholeList({
                      state: store.getState(),
                      field,
                      resource,
                      total: limit,
                      withFacets: isDatasetField && !isHomePage(location),
                      token,
                  })
                : data;

            // the first page may hold more than the maximum
            const listed = items.slice(0, limit);
            const truncated =
                listed.length > MAX_EXPORTED_RESOURCES ||
                (needsFetch && limit > MAX_EXPORTED_RESOURCES);
            const exported = listed
                .filter((item) => item.id)
                .slice(0, MAX_EXPORTED_RESOURCES);
            if (exported.length === 0) {
                throw new NothingToExportError();
            }
            const similarities = Object.fromEntries(
                exported.flatMap((item) =>
                    typeof item.similarity === 'number'
                        ? [[item.id, item.similarity]]
                        : [],
                ),
            );

            await postExport({
                exportID,
                token,
                body: {
                    uris: exported.map((item) => item.id),
                    ...(Object.keys(similarities).length > 0 && {
                        similarities,
                    }),
                    // the resource page the list is displayed on
                    ...(!isDatasetField &&
                        resource?.uri && { resourceUri: resource.uri }),
                    labels: Object.fromEntries(
                        Object.entries(LABEL_KEYS).map(([label, key]) => [
                            label,
                            translate(key),
                        ]),
                    ),
                },
            });

            return { truncated };
        },
        onSuccess: ({ truncated }) => {
            if (truncated) {
                toast(
                    translate('resources_export_truncated', {
                        max: MAX_EXPORTED_RESOURCES,
                    }),
                    { type: 'info' },
                );
            }
        },
        onError: (error) => {
            if (error instanceof NothingToExportError) {
                toast(translate('resources_export_nothing'), { type: 'info' });
                return;
            }
            toast(translate('resources_export_error'), { type: 'error' });
        },
    });

    return { exportList: mutation.mutate, isExporting: mutation.isLoading };
};
