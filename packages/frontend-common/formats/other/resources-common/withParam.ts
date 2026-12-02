import type { ResourcesListArgs } from './types';

type Params = NonNullable<ResourcesListArgs['params']>;

// The args with params[key] set to value, or without it when value is undefined.
export const withParam = <A extends ResourcesListArgs, K extends keyof Params>(
    args: A,
    key: K,
    value?: Params[K],
): A => {
    const { [key]: _removed, ...params } = args.params ?? {};
    return {
        ...args,
        params: value === undefined ? params : { ...params, [key]: value },
    };
};
