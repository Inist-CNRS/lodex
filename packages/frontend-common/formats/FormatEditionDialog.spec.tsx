import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestI18N } from '../i18n/I18NContext';
import FormatEditionDialog from './FormatEditionDialog';

jest.mock('./formats', () => ({
    FORMATS_CATALOG: [
        {
            name: 'fake',
            componentName: 'fake',
            component: {
                Component: (): null => null,
                AdminComponent: (): null => null,
                defaultArgs: {},
                initialArgs: { useSearchSyndication: true },
                isValidArgs: (args: { ok?: boolean }) => args.ok !== false,
            },
        },
    ],
}));

const setup = (args: object, onChange = jest.fn()) =>
    render(
        <TestI18N>
            <FormatEditionDialog
                isOpen
                handleClose={jest.fn()}
                formats={[{ name: 'fake', componentName: 'fake' }]}
                currentValue="fake"
                field={
                    {
                        value: { name: 'fake', args },
                        onChange,
                    } as never
                }
            />
        </TestI18N>,
    );

describe('FormatEditionDialog', () => {
    it('disables the confirm button when the format args are invalid', () => {
        setup({ ok: false });
        expect(screen.getByRole('button', { name: 'confirm' })).toBeDisabled();
    });

    it('enables the confirm button when the format args are valid', () => {
        setup({ ok: true });
        expect(screen.getByRole('button', { name: 'confirm' })).toBeEnabled();
    });

    it('saves the initial args under the args of a format saved before them', async () => {
        const onChange = jest.fn();
        setup({ ok: true }, onChange);
        await userEvent.click(screen.getByRole('button', { name: 'confirm' }));
        expect(onChange).toHaveBeenCalledWith({
            name: 'fake',
            args: { ok: true, useSearchSyndication: true },
        });
    });

    it('keeps a saved value over the initial args', async () => {
        const onChange = jest.fn();
        setup({ ok: true, useSearchSyndication: false }, onChange);
        await userEvent.click(screen.getByRole('button', { name: 'confirm' }));
        expect(onChange).toHaveBeenCalledWith({
            name: 'fake',
            args: { ok: true, useSearchSyndication: false },
        });
    });
});
