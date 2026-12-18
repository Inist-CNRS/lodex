import { fromFields } from '@lodex/frontend-common/sharedSelectors';

// A publication needs a resource title field (syndication level 1): the API
// refuses it otherwise
// @ts-expect-error TS7006
export const selectHasResourceTitle = (state) =>
    !!fromFields.getResourceTitleFieldName(state);

// Data to publish, but no resource title: the publication is refused for that
// alone. Without data, nothing is published anyway.
// @ts-expect-error TS7006
export const selectIsResourceTitleMissing = (state) =>
    fromFields.getAllListFields(state).some(({ name }) => name !== 'uri') &&
    !selectHasResourceTitle(state);
