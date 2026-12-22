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

    it('should show a page as a summary, then the field that is clicked', () => {
        pages.goToPages();
        pages.createPage('Animaux marins');
        fields.createNewField();
        pages.chooseLayout('Summary');
        pages.toggleVisible();
        datasetImportPage.publish();

        pages.visitSite('animaux-marins');
        cy.get('#content').contains('FIELD').should('not.exist');
        // a short page keeps the version at the bottom of the window
        cy.get('#version').should(([version]) => {
            expect(version.getBoundingClientRect().bottom).to.be.closeTo(
                version.ownerDocument.documentElement.clientHeight,
                1,
            );
        });
        cy.get('.graph-summary')
            .contains('a', /newField/)
            .click();
        cy.location('pathname').should('match', /\/animaux-marins\/[^/]+$/);
        cy.get('#content').contains('.property', 'FIELD').should('be.visible');

        // the link of a field can be shared
        cy.reload();
        cy.get('#content').contains('.property', 'FIELD').should('be.visible');
        cy.findByRole('link', { name: 'Back to the summary' }).click();
        cy.get('.graph-summary')
            .contains('a', /newField/)
            .should('be.visible');
    });
});
