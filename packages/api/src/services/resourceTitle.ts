// Title of a published resource: its last version's value for the resource
// title field, or for the title field of its subresource.
export function getResourceTitle(
    resource: any,
    titleField: any,
    subResourceTitleFields: any,
) {
    const lastVersion = resource.versions[resource.versions.length - 1];
    const currentResourceTitleField = resource.subresourceId
        ? subResourceTitleFields.find(
              ({ subresourceId }: any) =>
                  subresourceId === resource.subresourceId,
          )
        : titleField;

    return lastVersion[currentResourceTitleField?.name];
}
