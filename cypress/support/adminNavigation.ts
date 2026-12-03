import { goToPublishedResources } from './datasetImportPage';

export const goToData = () => {
    cy.get('.sidebar').contains('Data').click({ force: true }); // avoid bug due of detached DOM element

    cy.location('hash').should('contains', '#/data/existing');
};

export const goToDisplay = () => {
    cy.get('.sidebar').contains('Layout').click({ force: true }); // avoid bug due of detached DOM element

    cy.location('hash').should('equal', '#/display/dataset');
};
export const goToPreComputation = () => {
    // not "Precomputed data"
    cy.get('.sidebar')
        .contains(/^Precomputed$/)
        .click({ force: true }); // avoid bug due of detached DOM element

    cy.location('hash').should('equal', '#/data/precomputed');
};

export const goToResourcePage = () => {
    cy.get('.sidebar').contains('Layout').click({ force: true }); // avoid bug due of detached DOM element

    cy.location('hash').should('equal', '#/display/dataset');
    cy.get('.sidebar').contains('Main resource').click();
    cy.wait(500);
    cy.location('hash').should('equal', '#/display/document/main');
};

export const publishAndGoToPublishedData = () => {
    cy.contains('button', 'Publish').click();
    cy.wait(500);
    cy.get('div[role="dialog"] div[role="progressbar"]', {
        timeout: 10000,
    }).should('not.exist');

    cy.wait(1000);
    goToData();
    // no longer appears ?
    // cy.get('[aria-label="unpublish"').should('be.visible');
    cy.wait(1000);
    goToPublishedResources();
};
