// Most resources a list export holds (the browser and the API route).
export const MAX_EXPORTED_RESOURCES = 1000;

// What the API sends to the exporters to export a list of resources
// (`resourcesExport` of the query). @ezs/lodex keeps its own copy
// (injectResourcesExport.ts): it does not depend on @lodex/common.
export type ResourcesExport = {
    uris: string[];
    columns: { label: string; value: string }[];
    similarity?: { label: string; values: Record<string, number> };
};
