import type { SVGProps } from 'react';

const SankeyIcon = (props: SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
        <path fill="currentColor" d="M1 4h3v16H1zM20 2h3v9h-3zM20 15h3v7h-3z" />
        <path
            fill="currentColor"
            opacity=".55"
            d="M4 4C12 4 12 2 20 2v9c-8 0-8 2-16 2zM4 13c8 0 8 2 16 2v7c-8 0-8-2-16-2z"
        />
    </svg>
);
export default SankeyIcon;
