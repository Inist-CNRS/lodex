import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import FieldCaption from './FieldCaption';
import FieldComposedOf from './FieldComposedOf';

const TestForm = ({ children }: { children: ReactNode }) => {
    const form = useForm();
    return (
        <TestI18N>
            <FormProvider {...form}>{children}</FormProvider>
        </TestI18N>
    );
};

// The links to other fields of the display tab: one label per input, its
// help in a "?", and no empty box
describe('the links to other fields', () => {
    it('labels the caption select once, with its help and "None" shown', () => {
        render(
            <TestForm>
                <FieldCaption fields={[]} scope="document" />
            </TestForm>,
        );
        const select = screen.getByRole('combobox', { name: /caption_of/ });
        expect(select).toHaveTextContent('completes_field_none');
        expect(screen.getByRole('button', { name: 'help' })).toBeVisible();
        expect(screen.queryByText('caption_field')).not.toBeInTheDocument();
    });

    it('labels the composed of input once, with its help and a placeholder', () => {
        render(
            <TestForm>
                <FieldComposedOf fields={[]} scope="document" />
            </TestForm>,
        );
        const input = screen.getByRole('combobox', { name: 'composed_of' });
        expect(input).toHaveAttribute(
            'placeholder',
            'fields_composed_of_placeholder',
        );
        expect(screen.getByRole('button', { name: 'help' })).toBeVisible();
        expect(
            screen.queryByText('wizard_composed_of'),
        ).not.toBeInTheDocument();
    });
});
