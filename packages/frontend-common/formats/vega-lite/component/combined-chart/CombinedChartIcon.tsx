import type { SVGProps } from 'react';
const CombinedChartIcon = (props: SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
        <path
            fill="currentColor"
            opacity=".6"
            d="M3 13h4v8H3zM10 9h4v12h-4zM17 5h4v16h-4z"
        />
        <path
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            d="m5 9 7 3 7-8"
        />
        <circle cx="5" cy="9" r="1.5" fill="currentColor" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        <circle cx="19" cy="4" r="1.5" fill="currentColor" />
    </svg>
);
export default CombinedChartIcon;
