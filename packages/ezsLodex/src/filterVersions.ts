export default function filterVersions(data: any, feed: any) {
    if (data && data.versions) {
        // the publication also stores a `lastVersion` copy of the fields: left in
        // place, the exports would hold them twice, hidden fields included
        const { versions, lastVersion: _copy, ...dataWithoutVersions } = data;
        const lastVersion = versions[versions.length - 1];

        feed.send({
            ...dataWithoutVersions,
            ...lastVersion,
        });
        return;
    }

    feed.send(data);
}
