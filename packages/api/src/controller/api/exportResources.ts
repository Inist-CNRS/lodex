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
        fields,
    ] = await Promise.all([
        ctx.field.findOne({ overview: Overview.DATASET_TITLE }),
        ctx.publishedCharacteristic.findLastVersion(),
        resourceUri ? ctx.field.findResourceTitle() : null,
        resourceUri ? ctx.field.findSubResourceTitles() : [],
        resourceUri ? ctx.publishedDataset.findByUri(resourceUri) : null,
        ctx.field.findAll(),
    ]);
    const instanceName =
        (datasetTitleField?.name &&
            publishedCharacteristic?.[datasetTitleField.name]) ||
        ctx.tenant;
    // a browser in a privacy context sends the Origin "null"
    const headerOrigin = ctx.request.header?.origin;
    const origin =
        headerOrigin && headerOrigin !== 'null' ? headerOrigin : host;
    // the exporters rename the fields to their labels: a column of the export
    // with the label of a field would overwrite that field
    const fieldLabels = new Set(
        fields.map(({ label }: { label: string }) => label),
    );
    const toColumnLabel = (label: string) =>
        fieldLabels.has(label) ? `${label} (export)` : label;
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
            {
                label: toColumnLabel(labels.instance),
                value: String(instanceName),
            },
            { label: toColumnLabel(labels.instanceLink), value: instanceLink },
            {
                label: toColumnLabel(labels.resource),
                value: resourceTitle == null ? '' : String(resourceTitle),
            },
            { label: toColumnLabel(labels.resourceLink), value: resourceLink },
            {
                label: toColumnLabel(labels.exportDate),
                value: now.toISOString(),
            },
        ],
        ...(similarities
            ? {
                  similarity: {
                      label: toColumnLabel(labels.similarity),
                      values: similarities,
                  },
              }
            : {}),
    };
};
