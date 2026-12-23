import { connect } from 'react-redux';

import { LoginCard } from './LoginCard';

type LoginComponentProps = {
    target?: 'root' | 'admin';
};

// same card as the admin's login, with a link to the other back office
export const LoginComponent = ({ target = 'admin' }: LoginComponentProps) =>
    target === 'root' ? (
        <LoginCard
            subheader="admin_subheader"
            linkLabel="root_panel_link"
            linkHref="/instances"
        />
    ) : (
        <LoginCard
            subheader="user_subheader"
            linkLabel="admin_panel_link"
            linkHref="admin#/login"
        />
    );

export const mapStateToProps = () => ({});

export default connect(mapStateToProps)(LoginComponent);
