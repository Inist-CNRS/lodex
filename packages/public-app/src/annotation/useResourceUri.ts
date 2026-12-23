import { useMemo } from 'react';
import { useRouteMatch } from 'react-router';

// Names the address of a page, to tell it from the custom pages
export const getPageRoute = (slug: string) => `/:pageSlug(${slug})`;

export function useResourceUri() {
    const routeMatch = useRouteMatch();

    return useMemo(() => {
        const { path, params } = routeMatch;

        if (path === '/uid:/:uri') {
            // @ts-expect-error TS2339
            return `uid:/${params.uri}`;
        }

        if (path === '/ark:/:naan/:rest') {
            // @ts-expect-error TS2339
            return `ark:/${params.naan}/${params.rest}`;
        }

        if (path === '/graph/:name') {
            // @ts-expect-error TS2339
            return `/graph/${params.name}`;
        }

        // @ts-expect-error TS2339
        if (params.pageSlug) {
            // @ts-expect-error TS2339
            return `/${params.pageSlug}`;
        }

        if (path === '/') {
            return '/';
        }

        return null;
    }, [routeMatch]);
}
