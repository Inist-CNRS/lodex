import { Route, Switch } from 'react-router-dom';
import { SCOPE_PAGE } from '@lodex/common';
import FieldEditForm from '../fields/wizard';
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
        <Route exact path="/display/pages/:pageId/edit/:fieldName?">
            {/*
             // @ts-expect-error TS2322 */}
            <FieldEditForm filter={SCOPE_PAGE} />
        </Route>
    </Switch>
);

export const PagesRoute = withInitialData(PagesRouteComponent);
