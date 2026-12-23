import { fillInputWithFixture } from './forms';
import * as adminNavigation from './adminNavigation';
import { DEFAULT_TENANT } from '@lodex/common';

export const openImport = () => {
    adminNavigation.goToData();
    cy.location('pathname').should('equal', '/data/existing');
};

export const selectLoader = (loaderName = 'automatic') => {
    cy.get('.select-loader').first().click();
    cy.get(`[role="listbox"] li[data-value="${loaderName}"]`).click();
};

export const addFile = (filename: string, mimeType = 'text/csv') => {
    fillInputWithFixture('input[type=file]', filename, mimeType);
    cy.wait(300);
    selectLoader();
    cy.get('.btn-upload-dataset').click({ force: true });
    cy.wait(1000);
};

export const addFileWithoutClick = (
    filename: string,
    mimeType = 'text/csv',
) => {
    fillInputWithFixture('input[type=file]', filename, mimeType);
    cy.wait(300);
};
export const importAnnotations = (filename: string) => {
    fillInputWithFixture(
        'input[name="import_annotations"]',
        filename,
        'application/json',
    );

    cy.findByText(`${filename} file have been imported successfully.`, {
        timeout: 2000,
    }).should('exist');

    cy.wait(1000);
};

export const importDataset = (filename: string, mimeType = 'text/csv') => {
    addFile(filename, mimeType);
    cy.get('[role="grid"]', { timeout: 12000 }).should('exist');
};

export const importOtherDataset = (filename: string, mimeType = 'text/csv') => {
    fillInputWithFixture('input[type=file]', filename, mimeType);
    cy.wait(300);
    selectLoader();
    cy.get('.btn-upload-dataset').should('be.enabled');
    cy.get('.btn-upload-dataset').click({ force: true });
    cy.get('#confirm-upload', { timeout: 3000 }).should('be.visible');
    cy.wait(300);
    cy.contains('Accept').click({ force: true });
    cy.get('[role="grid"]', { timeout: 12000 }).should('exist');
};

export const importMoreDataset = (filename: string, mimeType = 'text/csv') => {
    cy.contains('Add more').click({ force: true });

    fillInputWithFixture('input[type=file]', filename, mimeType);
    cy.wait(300);
    selectLoader();

    cy.get('.btn-upload-dataset').click({ force: true });
    cy.get('#confirm-upload', { timeout: 3000 }).should('be.visible');
    cy.wait(300);
    cy.contains('Accept').click({ force: true });
    cy.get('[aria-label="unpublish"]', { timeout: 2000 }).should('be.visible');
};

// The format applies at once; its settings show under it, saved with the field
export const fillTabDisplayFormat = (format: string) => {
    cy.get('[data-testid="open-format-catalog"]').click();
    cy.get(`[role="dialog"] [data-value="${format}"]`).click();
    cy.get('#format-settings').should('exist');
};

export const fillSyndication = (syndication: string, columnName: string) => {
    cy.get('.sidebar').contains('Search & Facet').click();
    cy.get(
        `[data-testid="autocomplete_search_syndication_${syndication}"]`,
    ).click();
    cy.get('[role="listbox"]').contains(columnName).click({ force: true });
    saveSearchPage();
};

// the search page saves its changes on "Save" only
const saveSearchPage = () => {
    cy.get('.btn-save').click();
    cy.get('.btn-save').should('not.exist');
};

export const setSearchable = (fieldLabel: string) => {
    cy.get('.sidebar').contains('Search & Facet').click();
    cy.get(
        `tr[data-field-label="${fieldLabel}"] [data-testid="toggle-searchable"] input`,
    ).check();
    saveSearchPage();
};

export const addColumn = (columnName: string, options: any = {}) => {
    cy.get(`[data-testid="add-field-dropdown"]`).click();
    cy.contains('From a column').click();
    cy.get('#add-field-column').click();
    cy.get('[role="listbox"]').contains(columnName).click();
    cy.get('[role="dialog"]').contains('button', 'Add').click();

    if (options.composedOf && options.composedOf.length > 1) {
        cy.contains('Existing Column(s)').click();
        cy.get('[data-testid="source-value-from-columns"]').click();

        options.composedOf.map((value: string) => {
            if (value !== columnName) {
                cy.get('[role="listbox"]').contains(value).click();
            }
        });
    }

    if (options.display) {
        cy.get('#tab-display').click();
        const { format } = options.display;

        if (format) {
            fillTabDisplayFormat(format);
        }
    }

    cy.get('.btn-save').click();
    cy.get('.wizard').should('not.exist');

    cy.wait(1000);

    if (options.searchable) {
        setSearchable(columnName);
    }

    if (options.syndication) {
        fillSyndication(options.syndication, columnName);
    }
};

export const setOperationTypeInWizard = (value = 'DEFAULT') => {
    cy.get('.wizard', { timeout: 5000 }).should('be.visible');
    cy.wait(1000);
    cy.get('[data-testid="change-operation"]').first().click();
    cy.get(`[role="dialog"] [data-value="${value}"]`).click();
    cy.get('.btn-save').click();
    cy.get('.wizard').should('not.exist');
};

export const publish = () => {
    cy.get('.btn-publish button').click();
    adminNavigation.goToData();
    cy.wait(3000);
    cy.get('[aria-label="unpublish"]', { timeout: 2000 }).should('be.visible');
};

export const goToPublishedResources = () => {
    cy.get('.go-published-button', { timeout: 1000 }).click();
    cy.location('pathname').should('equal', `/instance/${DEFAULT_TENANT}`);
};

export const goToModel = () => {
    adminNavigation.goToDisplay();

    cy.get('button').contains('add characteristic').should('be.visible');
};

export const importModel = (
    filename: string,
    mimeType = 'application/json',
) => {
    adminNavigation.goToDisplay();
    cy.get('[aria-label="Open menu"]').click();
    // the empty layout page has its own "Import a model" button
    cy.get('[role="menu"]').contains('Import a model').click();
    fillInputWithFixture('input[name="file_model"]', filename, mimeType);
    cy.wait(300);
};

const checkLoaderItem = (label: string) => {
    cy.get('li>div').contains(label).scrollIntoView().should('be.visible');
};

export const checkListOfSupportedFileFormats = () => {
    cy.get('.open-loaders').click({ force: true });
    cy.wait(500);
    cy.get('button.format-category').should('have.length', 6);
    checkLoaderItem('CSV - with semicolon');
    checkLoaderItem('XML - TEI document');
    checkLoaderItem('JSON - from Lodex API');
    checkLoaderItem('XML - ATOM feed');
    cy.get('button').contains('Cancel').click({ force: true });
};

export const checkListOfFiltererFileFormats = () => {
    cy.get('.open-loaders').click({ force: true });
    cy.wait(500);
    cy.get('button').contains('TSV').click();
    cy.get('li>div>span').should('have.length', 4);
    cy.get('button').contains('Cancel').click({ force: true });
};
