import {
    getResourceUri,
    MAX_EXPORTED_RESOURCES,
    Overview,
    type ResourcesExport,
} from '@lodex/common';
import { z } from 'zod';
import { getResourceTitle } from '../../services/resourceTitle';

export const exportResourcesSchema = z.object({
    uris: z.array(z.string().min(1)).min(1).max(MAX_EXPORTED_RESOURCES),
    resourceUri: z.string().min(1).optional(),
    similarities: z.record(z.string(), z.number()).optional(),
    labels: z.object({
        instance: z.string(),
        instanceLink: z.string(),
        resource: z.string(),
        resourceLink: z.string(),
        exportDate: z.string(),
        similarity: z.string(),
    }),
});

export type ExportResourcesBody = z.infer<typeof exportResourcesSchema>;

// `host` is the address of the instance when the browser sends no Origin
// header (the API runs behind a proxy: the address of the request is not the
// public one).
export const buildResourcesExport = async (
    ctx: any,
    body: ExportResourcesBody,
    host: string,
    now = new Date(),
): Promise<ResourcesExport> => {
    const { uris, resourceUri, similarities, labels } = body;

    const [
        datasetTitleField,
        publishedCharacteristic,
        titleField,
        subResourceTitleFields,
        resource,
    ] = await Promise.all([
        ctx.field.findOne({ overview: Overview.DATASET_TITLE }),
        ctx.publishedCharacteristic.findLastVersion(),
        resourceUri ? ctx.field.findResourceTitle() : null,
        resourceUri ? ctx.field.findSubResourceTitles() : [],
        resourceUri ? ctx.publishedDataset.findByUri(resourceUri) : null,
    ]);
    const instanceName =
        (datasetTitleField?.name &&
            publishedCharacteristic?.[datasetTitleField.name]) ||
        ctx.tenant;
    const origin = ctx.request.header?.origin || host;
    const instanceLink = `${origin}/instance/${ctx.tenant}`;

    const resourceTitle = resource
        ? getResourceTitle(resource, titleField, subResourceTitleFields)
        : null;
    const resourceLink = resource
        ? `${instanceLink}${getResourceUri({ uri: resourceUri })}`
        : '';

    return {
        uris,
        columns: [
            { label: labels.instance, value: String(instanceName) },
            { label: labels.instanceLink, value: instanceLink },
            {
                label: labels.resource,
                value: resourceTitle == null ? '' : String(resourceTitle),
            },
            { label: labels.resourceLink, value: resourceLink },
            { label: labels.exportDate, value: now.toISOString() },
        ],
        ...(similarities
            ? {
                  similarity: {
                      label: labels.similarity,
                      values: similarities,
                  },
              }
            : {}),
    };
};
