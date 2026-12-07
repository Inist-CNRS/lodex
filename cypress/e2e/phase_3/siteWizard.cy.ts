import { teardown } from '../../support/authentication';
import * as menu from '../../support/menu';

const wizardTitle = () => cy.contains('Welcome to Lodex', { timeout: 15000 });

describe('Site wizard', () => {
    before(() => {
        // the other specs mark the wizard as dismissed (see support/index.ts)
        Cypress.expose('SHOW_SITE_WIZARD', true);
    });

    after(() => {
        Cypress.expose('SHOW_SITE_WIZARD', false);
    });

    beforeEach(() => {
        teardown();
        menu.openAdvancedDrawer();
        menu.goToAdminDashboard();
    });

    it('opens on an empty instance and leads to the manual configuration', () => {
        wizardTitle().should('be.visible');
        cy.location('hash').should('include', '/site-wizard');

        // nothing chosen yet: it closes without a confirmation
        cy.contains('button', 'Configure manually').click();

        cy.location('hash').should('include', '/data/existing');
        cy.contains('Welcome to Lodex').should('not.exist');
        cy.get('.btn-upload-dataset').should('exist');
    });

    it('starts the model path on its first step', () => {
        wizardTitle().should('be.visible');

        cy.contains('button', 'Start').click();

        cy.contains('Step 1 of 4').should('be.visible');
    });

    it('no longer opens by itself once dismissed, but from the data page', () => {
        wizardTitle().should('be.visible');
        cy.contains('button', 'Configure manually').click();

        cy.reload();
        cy.get('.btn-upload-dataset', { timeout: 15000 }).should('exist');
        // the wizard would open once the loaders and fields are loaded
        cy.wait(3000);
        cy.location('hash').should('include', '/data/existing');
        cy.contains('Welcome to Lodex').should('not.exist');

        // the choice is made: the wizard opens on its first step
        cy.contains('button', 'Generate the site from a model').click();
        cy.location('hash').should('include', '/site-wizard');
        cy.contains('Step 1 of 4', { timeout: 15000 }).should('be.visible');
        cy.contains('Welcome to Lodex').should('not.exist');
    });
});
