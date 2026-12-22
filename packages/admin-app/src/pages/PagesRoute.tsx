import { Route, Switch } from 'react-router-dom';
import withInitialData from '../withInitialData';
import { AddPage } from './AddPage';
import { EditPage } from './EditPage';
import { PageList } from './PageList';

const PagesRouteComponent = () => (
    <Switch>
        <Route exact path="/display/pages">
            <PageList />
        </Route>
        <Route exact path="/display/pages/add">
            <AddPage />
        </Route>
        <Route exact path="/display/pages/:pageId">
            <EditPage />
        </Route>
    </Switch>
);

export const PagesRoute = withInitialData(PagesRouteComponent);
