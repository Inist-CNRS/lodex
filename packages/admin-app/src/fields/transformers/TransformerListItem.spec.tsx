import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import TransformerListItem from './TransformerListItem';

const Form = ({
    transformers,
    children,
}: {
    transformers: unknown[];
    children: ReactNode;
}) => {
    const form = useForm({ defaultValues: { transformers } });
    return (
        <TestI18N>
            <FormProvider {...form}>{children}</FormProvider>
        </TestI18N>
    );
};

describe('TransformerListItem', () => {
    it('shows what an operation that no longer exists still holds', () => {
        const transformer = {
            id: '1',
            operation: 'OLD_OPERATION',
            args: [{ name: 'with', type: 'string', value: 'x' }],
        };
        render(
            <Form transformers={[transformer]}>
                <TransformerListItem
                    transformer={transformer}
                    id="1"
                    index={0}
                    show
                    onRemove={jest.fn()}
                    onChangeOperation={jest.fn()}
                />
            </Form>,
        );

        expect(screen.getByText('with: x')).toBeInTheDocument();
    });
});
