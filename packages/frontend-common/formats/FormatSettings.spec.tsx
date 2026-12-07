import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestI18N } from '../i18n/I18NContext';
import FormatSettings, { isValidFormat } from './FormatSettings';

jest.mock('./formats', () => ({
    FORMATS_CATALOG: [
        {
            name: 'fake',
            componentName: 'fake',
            component: {
                Component: (): null => null,
                AdminComponent: ({
                    args,
                    onChange,
                }: {
                    args: object;
                    onChange(args: object): void;
                }) => (
                    <>
                        <output>{JSON.stringify(args)}</output>
                        <button
                            onClick={() => onChange({ ...args, ok: false })}
                        >
                            break
                        </button>
                        <button onClick={() => onChange(args)}>same</button>
                    </>
                ),
                defaultArgs: {},
                initialArgs: { useSearchSyndication: true },
                isValidArgs: (args: { ok?: boolean }) => args.ok !== false,
            },
        },
    ],
}));

const setup = (value: object | null, onChange = jest.fn()) => {
    render(
        <TestI18N>
            <FormatSettings field={{ value, onChange } as never} />
        </TestI18N>,
    );
    return onChange;
};

describe('FormatSettings', () => {
    it('shows nothing without a format', () => {
        setup(null);
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('completes the saved args with the initial args', () => {
        setup({ name: 'fake', args: { ok: true } });
        expect(screen.getByRole('status')).toHaveTextContent(
            JSON.stringify({ useSearchSyndication: true, ok: true }),
        );
    });

    it('keeps a saved value over the initial args', () => {
        setup({ name: 'fake', args: { useSearchSyndication: false } });
        expect(screen.getByRole('status')).toHaveTextContent(
            JSON.stringify({ useSearchSyndication: false }),
        );
    });

    it('writes the changed args in the form', async () => {
        const onChange = setup({ name: 'fake', args: { ok: true } });
        await userEvent.click(screen.getByRole('button', { name: 'break' }));
        expect(onChange).toHaveBeenCalledWith({
            name: 'fake',
            args: { useSearchSyndication: true, ok: false },
        });
    });

    it('does not change the form when the args stay the same', async () => {
        const onChange = setup({ name: 'fake', args: { ok: true } });
        await userEvent.click(screen.getByRole('button', { name: 'same' }));
        expect(onChange).not.toHaveBeenCalled();
    });

    it('says when the settings are invalid', () => {
        setup({ name: 'fake', args: { ok: false } });
        expect(screen.getByRole('alert')).toHaveTextContent(
            'format_invalid_settings',
        );
    });
});

describe('isValidFormat', () => {
    it('accepts no format and valid args, refuses invalid args', () => {
        expect(isValidFormat(null)).toBe(true);
        expect(isValidFormat({ name: 'fake', args: { ok: true } })).toBe(true);
        expect(isValidFormat({ name: 'fake', args: { ok: false } })).toBe(
            false,
        );
    });
});
