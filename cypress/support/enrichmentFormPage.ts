import * as adminNavigation from './adminNavigation';

export const openEnrichment = () => {
    adminNavigation.goToData();
    cy.get('.sidebar').contains('Enrichment').click({ force: true });
    cy.waitForNetworkIdle(500);
    // Attendre que les boutons de la toolbar soient visibles et stables
    cy.contains('Run All', { timeout: 15000 }).should('be.visible');
    cy.contains('Add more', { timeout: 15000 }).should('be.visible');
};

export const fillAdvancedEnrichment = (name = 'Enrichment') => {
    const rule = `
[use]
plugin = basics

[validate]
path = id
rule = required

path = value
rule = required

[assign]
path = value
value = get("value.Column 1")

[debug]

[throttle]
bySecond = 1
`;
    cy.contains('Add more').click();
    cy.waitForNetworkIdle(500);
    cy.findByLabelText('Name *').type(name);
    cy.contains('Advanced mode').click({ force: true });
    cy.get('textarea').type(rule, { force: true });
    cy.waitForNetworkIdle(500);
    cy.contains('Save').click({
        force: true,
    });
    // The toast closes after 5s: check it before waiting for the network, which can take longer
    cy.contains('Enrichment added successfully').should('exist');
    cy.waitForNetworkIdle(2000);
};

export const updateNameEnrichment = () => {
    cy.findByLabelText('Name *').clear();
    cy.findByLabelText('Name *').type('Enrichment');
    cy.contains('Save').click({
        force: true,
    });
    cy.waitForNetworkIdle(1000);
    cy.reload();
    cy.waitForNetworkIdle(1000);
    cy.findByLabelText('Name *').should('have.value', 'Enrichment');
};

export const runEnrichment = () => {
    cy.contains('Run').click({
        force: true,
    });
    cy.get('.progress-container').should('be.visible');
    cy.waitForNetworkIdle(500);
};

export const checkIfEnrichmentExistInDataset = () => {
    cy.get('[data-field="Enrichment"]').should('exist');
};
