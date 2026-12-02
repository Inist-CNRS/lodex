import { type ComponentType, type FunctionComponent } from 'react';
import { useFormContext, useWatch, type Control } from 'react-hook-form';

import {
    getResourcesSourceRoutine,
    SIMILAR_RESOURCES_ROUTINE,
} from './similarity';

// Gives the admin component `isSimilar`, true when the field's source is a
// similar-resources transformer, and `isKnownSource`, true when it is one of
// the Lodex resource routines. Without a form context both are false.
const withSimilarSource = <P extends object>(
    Content: ComponentType<P & { isSimilar: boolean; isKnownSource: boolean }>,
): FunctionComponent<P> => {
    // useWatch needs a form control: it is only called below, inside a form context.
    const WithForm = ({ control, ...props }: P & { control: Control }) => {
        const transformers = useWatch({ control, name: 'transformers' });
        const routine = getResourcesSourceRoutine(transformers);
        return (
            <Content
                {...(props as unknown as P)}
                isSimilar={routine === SIMILAR_RESOURCES_ROUTINE}
                isKnownSource={routine !== undefined}
            />
        );
    };

    const WithSimilarSource = (props: P) => {
        const formContext = useFormContext();

        if (!formContext) {
            return (
                <Content {...props} isSimilar={false} isKnownSource={false} />
            );
        }

        return <WithForm {...props} control={formContext.control} />;
    };

    return WithSimilarSource;
};

export default withSimilarSource;
