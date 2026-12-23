import { DEFAULT_TENANT } from '@lodex/common';

export const openAdvancedDrawer = () => {
    cy.get('.drawer').should('exist');

    cy.get('nav div').contains('More').click();

    cy.wait(3000);
    cy.get('.drawer .advanced-page').should('be.visible');
};

export const goToAdminDashboard = () => {
    cy.get('.advanced-page a').contains('Admin').click();
    cy.location('pathname').should(
        'equal',
        `/instance/${DEFAULT_TENANT}/admin`,
    );
};

export const goToHomePage = () => {
    cy.get('nav div').contains('Home').click();
};

export const openChartDrawer = () => {
    cy.get('nav div').contains('Graphs').click();
    cy.get('.graph-summary').should('be.visible');
};

export const clickOnChart = (name: string) => {
    cy.get('.graph-link').contains(name).click();
    cy.wait(1000);
};

export const goToChart = (name: string) => {
    clickOnChart(name);
    cy.get('.loading').should('not.exist');
    cy.get('.graph .title').contains(name).should('be.visible');
};

export const openSearchPage = () => {
    cy.get('nav div').contains('Search', { timeout: 1500 }).click();

    cy.location('pathname').should('match', /\/search$/);
    cy.get('.search .search-header').should('be.visible', {
        timeout: 1500,
    });
};

export const signOut = () => {
    cy.get('.advanced-page a').contains('Sign out').click();
    cy.location('pathname').should(
        'equal',
        `/instance/${DEFAULT_TENANT}/login`,
    );
};
