import React from 'react';
import AceEditor, { type IAceOptions } from 'react-ace';
import 'ace-builds/src-noconflict/mode-ini';
import 'ace-builds/src-noconflict/mode-json';
import 'ace-builds/src-noconflict/mode-ejs';
import 'ace-builds/src-noconflict/theme-monokai';
import 'ace-builds/src-noconflict/theme-textmate';

type SourceCodeFieldProps = {
    input: {
        value: string;
        onChange: (value: string) => void;
    };
    label?: string;
    dispatch?: any;
    mode?: string;
    // dark by default; textmate is light
    theme?: 'monokai' | 'textmate';
    style?: React.CSSProperties;
    width?: string;
    height?: string;
    setOptions?: IAceOptions;
    placeholder?: string;
};

export const SourceCodeField = ({
    input,
    label,
    dispatch,
    mode = 'ini',
    theme = 'monokai',
    ...custom
}: SourceCodeFieldProps) => (
    <AceEditor
        mode={mode}
        theme={theme}
        wrapEnabled={true}
        fontSize={14}
        value={input.value}
        onChange={input.onChange}
        showPrintMargin={false}
        {...custom}
        style={{
            ...custom.style,
            borderRadius: '5px',
            // keeps the z-indexes of the gutter inside the editor, under
            // sticky bars
            isolation: 'isolate',
        }}
    />
);

export default SourceCodeField;
