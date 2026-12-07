import { styled } from '@mui/material/styles';
import MuiButton, { type ButtonProps } from '@mui/material/Button';

const Button = styled(MuiButton)(({ theme }) => {
    return {
        color: theme.palette.grey[600],
        backgroundColor: 'transparent',
        '&:hover': {
            backgroundColor: 'transparent',
            textDecoration: 'underline',
        },
    };
});

const CancelButton = ({ className, ...props }: ButtonProps) => {
    return (
        <Button
            disableRipple
            // lets the admin theme give it the admin look
            className={['cancel-button', className].filter(Boolean).join(' ')}
            {...props}
        />
    );
};

export default CancelButton;
