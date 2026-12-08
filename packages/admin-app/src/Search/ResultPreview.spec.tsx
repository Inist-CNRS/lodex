import { fireEvent } from '@testing-library/react';
// @ts-expect-error TS7016
import { StyleSheetTestUtils } from 'aphrodite';
import { render } from '../test-utils';
import { ResultPreview, toText } from './ResultPreview';

const slotFields = {
    title: { name: 'ahc1', label: 'Titre' },
    subtitle: null,
    description: null,
    detail1: null,
    detail2: null,
};

const lines = [{ ahc1: 'First thesis' }, { ahc1: 'Second thesis' }];

describe('toText', () => {
    it('turns any field value into text', () => {
        expect(toText(['a', 'b'])).toBe('a, b');
        expect(toText({ x: 1 })).toBe('{"x":1}');
        expect(toText(undefined)).toBe('');
        expect(toText(1999)).toBe('1999');
    });
});

describe('ResultPreview', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());
    afterEach(() => StyleSheetTestUtils.clearBufferAndResumeStyleInjection());

    it('browses the dataset lines', () => {
        const screen = render(
            <ResultPreview lines={lines} slotFields={slotFields} />,
        );
        expect(screen.getByText('First thesis')).toBeTruthy();

        fireEvent.click(screen.getByLabelText('next'));

        expect(screen.getByText('Second thesis')).toBeTruthy();
        expect(
            (screen.getByLabelText('next') as HTMLButtonElement).disabled,
        ).toBe(true);
    });

    it('shows the last line when lines shrink below the current example', () => {
        const screen = render(
            <ResultPreview lines={lines} slotFields={slotFields} />,
        );
        fireEvent.click(screen.getByLabelText('next'));

        screen.rerender(
            <ResultPreview lines={[lines[0]]} slotFields={slotFields} />,
        );

        expect(screen.getByText('First thesis')).toBeTruthy();
    });

    it('shows the field labels when there is no data', () => {
        const screen = render(
            <ResultPreview lines={[]} slotFields={slotFields} />,
        );

        expect(screen.getByText('Titre')).toBeTruthy();
        expect(screen.getByText('result_preview_no_data')).toBeTruthy();
    });

    it('renders an object value as text', () => {
        const screen = render(
            <ResultPreview
                lines={[{ ahc1: { fr: 'Thèse' } }]}
                slotFields={slotFields}
            />,
        );

        expect(screen.getByText('{"fr":"Thèse"}')).toBeTruthy();
    });
});
