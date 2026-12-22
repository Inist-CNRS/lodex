import { teardown } from '../../support/authentication';
import * as datasetImportPage from '../../support/datasetImportPage';
import * as fields from '../../support/fields';
import * as menu from '../../support/menu';
import * as pages from '../../support/pages';
import { DEFAULT_TENANT } from '@lodex/common';

describe('Pages', () => {
    beforeEach(() => {
        teardown();
        menu.openAdvancedDrawer();
        menu.goToAdminDashboard();
        datasetImportPage.importDataset('dataset/film.csv');
        datasetImportPage.importModel('model/film.json');
    });

    it('should show a page with its own fields on the site while it is visible', () => {
        pages.goToPages();
        pages.createPage('Animaux marins');
        cy.findByLabelText('Slug').should('have.value', 'animaux-marins');

        fields.createNewField();
        cy.location('hash').should('match', /^#\/display\/pages\/[^/]+$/);
        cy.findByRole('gridcell', { name: /newField/ }).should('be.visible');
        pages.toggleVisible();
        datasetImportPage.publish();

        pages.visitSite('animaux-marins');
        cy.get('#content').contains('.property', 'FIELD').should('be.visible');

        pages.visitSite();
        cy.get('#content .property').should('exist');
        cy.get('#content').contains('FIELD').should('not.exist');

        cy.visit(`/instance/${DEFAULT_TENANT}/admin`);
        pages.goToPages();
        pages.openPage('Animaux marins');
        pages.toggleVisible();

        pages.visitSite('animaux-marins');
        cy.get('#content').contains('FIELD').should('not.exist');
    });
});
