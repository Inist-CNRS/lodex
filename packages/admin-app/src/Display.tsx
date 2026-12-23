import { Switch, Route, useRouteMatch, Redirect } from 'react-router';

import { DisplayRoute } from './DisplayRoute';
import AiSearchConfigPage from './aiSearch/AiSearchConfigPage';
import { PagesRoute } from './pages/PagesRoute';
import SearchFormConnected from './Search/SearchForm';

const DisplayComponent = () => {
    const { path } = useRouteMatch();
    return (
        <Switch>
            <Route exact path={`${path}/search`}>
                <SearchFormConnected />
            </Route>
            <Route exact path={`${path}/ai-search`}>
                <AiSearchConfigPage />
            </Route>
            <Route path={`${path}/pages`}>
                <PagesRoute />
            </Route>
            <Route path={`${path}/:filter`}>
                <DisplayRoute />
            </Route>
            <Route
                path={path}
                exact
                render={() => <Redirect to={`${path}/dataset`} />}
            />
        </Switch>
    );
};

export const Display = DisplayComponent;
