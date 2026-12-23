import { SCOPE_PAGE } from '@lodex/common';

/**
 * Only the admins see the fields of a hidden page: a visitor gets neither
 * their definition (a text field holds its value) nor their published value.
 */
export const withoutHiddenPages = async (
    ctx: any,
    fields: any[],
    characteristics?: Record<string, unknown> | null,
) => {
    if (
        ctx.state?.isAdmin ||
        !fields.some(({ scope }) => scope === SCOPE_PAGE)
    ) {
        return { fields, characteristics };
    }
    const visiblePageIds = (await ctx.page.findVisible()).map(({ _id }: any) =>
        _id.toString(),
    );
    const hiddenNames = fields
        .filter(
            ({ scope, pageId }) =>
                scope === SCOPE_PAGE && !visiblePageIds.includes(pageId),
        )
        .map(({ name }) => name);
    return {
        fields: fields.filter(({ name }) => !hiddenNames.includes(name)),
        characteristics:
            characteristics &&
            Object.fromEntries(
                Object.entries(characteristics).filter(
                    ([name]) => !hiddenNames.includes(name),
                ),
            ),
    };
};
