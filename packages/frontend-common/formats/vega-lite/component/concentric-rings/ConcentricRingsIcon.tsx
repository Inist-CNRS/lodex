import type { SVGProps } from 'react';
const ConcentricRingsIcon = (props: SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
        <circle
            cx="12"
            cy="12"
            r="9"
            stroke="currentColor"
            strokeWidth="3"
            fill="none"
            strokeDasharray="28 2 17 2 5 3"
        />
        <circle
            cx="12"
            cy="12"
            r="5"
            stroke="currentColor"
            strokeWidth="3"
            fill="none"
            strokeDasharray="20 2 8 2"
        />
    </svg>
);
export default ConcentricRingsIcon;
