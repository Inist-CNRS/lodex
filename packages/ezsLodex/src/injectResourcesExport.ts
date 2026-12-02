// Same shape as `ResourcesExport` in @lodex/common (resourcesExport.ts):
// @ezs/lodex does not depend on @lodex/common.
export type ResourcesExport = {
    uris: string[];
    columns: { label: string; value: string }[];
    similarity?: { label: string; values: Record<string, number> };
};

/**
 * Restore the order of the exported resources (the `$in` filter of
 * `LodexBuildContext` does not keep it) and add the export columns
 * (metadata and similarity).
 *
 * Without `resourcesExport`, the items pass through unchanged.
 *
 * ```ini
 * [LodexInjectResourcesExport]
 * resourcesExport = env('resourcesExport')
 * ```
 *
 * @param {ResourcesExport} resourcesExport uris, columns and similarity of the export
 * @name injectResourcesExport
 * @export
 */
export default function injectResourcesExport(this: any, data: any, feed: any) {
    const resourcesExport: ResourcesExport | undefined =
        this.getParam('resourcesExport');

    if (!resourcesExport) {
        if (this.isLast()) {
            return feed.close();
        }
        return feed.send(data);
    }

    this.resourcesBuffer ??= [];

    if (!this.isLast()) {
        this.resourcesBuffer.push(data);
        return feed.end();
    }

    const { uris, columns = [], similarity } = resourcesExport;
    const position = new Map<string, number>(
        uris.map((uri, index) => [uri, index]),
    );

    this.resourcesBuffer
        .flatMap((item: any) => {
            const index = position.get(item?.uri);
            return index === undefined ? [] : [{ index, item }];
        })
        .sort((a: any, b: any) => a.index - b.index)
        .forEach(({ item }: any) => {
            const result = { ...item };
            columns.forEach(({ label, value }) => {
                result[label] = value;
            });
            if (similarity) {
                result[similarity.label] = similarity.values[item.uri] ?? '';
            }
            feed.write(result);
        });
    return feed.close();
}
