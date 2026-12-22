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

// A publication without resource title field (syndication level 1) has no
// title to show, and its similar resources find nothing: it is refused before
// any publisher job is queued (the failure of that job clears the published
// site). Also the translation key of the refusal.
export const RESOURCE_TITLE_REQUIRED = 'publish_resource_title_required';

export type ResourceTitleContext = {
    field: { findResourceTitle(): Promise<unknown> };
};

export const hasResourceTitle = async (ctx: ResourceTitleContext) =>
    !!(await ctx.field.findResourceTitle());
