import { DEFAULT_TENANT } from '@lodex/common';
import * as adminNavigation from './adminNavigation';

const savePage = () => {
    cy.intercept({ url: /\/api\/page/, method: /POST|PUT/ }).as('savePage');
    cy.get('.page-form .btn-save').click();
    cy.wait('@savePage').its('response.statusCode').should('equal', 200);
};

export const goToPages = () => {
    adminNavigation.goToDisplay();
    cy.get('.sidebar')
        .contains('a', /^Pages$/)
        .click();
    cy.location('hash').should('equal', '#/display/pages');
};

export const createPage = (name: string) => {
    cy.findByRole('link', { name: 'New page' }).click();
    cy.findByLabelText('Internal name *').type(name);
    savePage();
    cy.location('hash').should('match', /^#\/display\/pages\/[0-9a-f]{24}$/);
};

export const openPage = (name: string) => {
    cy.findByRole('cell', { name }).click();
    cy.findByLabelText('Internal name *').should('have.value', name);
};

export const toggleVisible = () => {
    cy.findByLabelText('Visible').click();
    savePage();
};

export const chooseLayout = (layout: 'Classic' | 'Summary') => {
    cy.findByLabelText('Layout').click();
    cy.findByRole('option', { name: new RegExp(`^${layout}`) }).click();
    savePage();
};

export const visitSite = (path = '') => {
    cy.visit(`/instance/${DEFAULT_TENANT}/${path}`);
    cy.get('nav').contains('Home').should('be.visible');
};
