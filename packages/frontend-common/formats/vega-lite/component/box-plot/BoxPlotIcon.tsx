import type { SVGProps } from 'react';

const BoxPlotIcon = (props: SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 5v4m0-2h4m9 0h5m0-2v4M6 4h9v6H6zM10 4v6" />
            <path d="M4 15v4m0-2h5m9 0h4m0-2v4M9 14h9v6H9zM15 14v6" />
        </g>
    </svg>
);
export default BoxPlotIcon;
