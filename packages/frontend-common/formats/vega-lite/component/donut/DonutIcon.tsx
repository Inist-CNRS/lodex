import type { SVGProps } from 'react';
const DonutIcon = (props: SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
        <circle
            cx="12"
            cy="12"
            r="8"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeDasharray="22 2 15 2 7 2"
        />
    </svg>
);
export default DonutIcon;
