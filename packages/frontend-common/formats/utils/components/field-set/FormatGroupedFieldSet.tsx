import type { ReactNode } from 'react';

type FormatGroupedFieldSetProps = {
    children: ReactNode;
};

const FormatGroupedFieldSet = ({ children }: FormatGroupedFieldSetProps) => {
    return <div style={{ display: 'grid', gap: 12 }}>{children}</div>;
};

export default FormatGroupedFieldSet;
