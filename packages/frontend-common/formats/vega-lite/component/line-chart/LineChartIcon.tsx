import type { SVGProps } from 'react';
const LineChartIcon = (props: SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
        <path
            d="M3 3v18h19M5 16l5-7 5 4 6-9"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.8"
            strokeLinejoin="round"
        />
        <path d="M5 16l5-7 5 4 6-9v15H5z" fill="currentColor" opacity=".22" />
    </svg>
);
export default LineChartIcon;
