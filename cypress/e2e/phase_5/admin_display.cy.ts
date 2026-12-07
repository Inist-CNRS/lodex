import { teardown } from '../../support/authentication';
import * as datasetImportPage from '../../support/datasetImportPage';
import * as fields from '../../support/fields';
import * as menu from '../../support/menu';

describe('Home Page', () => {
    beforeEach(() => {
        teardown();
        menu.openAdvancedDrawer();
        menu.goToAdminDashboard();

        datasetImportPage.importDataset('dataset/film.csv');
    });

    it('should automatically bind home page field icon', () => {
        cy.findByRole('link', {
            name: /Layout/,
        }).click();

        fields.createNewField();

        cy.findByRole('gridcell', {
            name: /newField/,
            timeout: 1000,
        })
            .should('be.visible')
            .then((parent) => {
                cy.findByTestId('HomeIcon', {
                    container: parent,
                    timeout: 500,
                }).should('be.visible');
            });
    });

    it('should automatically bind main resource page field icon', () => {
        cy.findByRole('link', {
            name: /Layout/,
            timeout: 1000,
        }).click();

        cy.findByRole('link', {
            name: /Main resource/,
            timeout: 1000,
        }).click();

        fields.createNewField();

        cy.findByRole('gridcell', {
            name: /newField/,
            timeout: 1000,
        })
            .should('be.visible')
            .then((parent) => {
                cy.findByTestId('ArticleIcon', {
                    container: parent,
                    timeout: 500,
                }).should('be.visible');
            });
    });

    it('should not select any icon when editing field if field has no icon', () => {
        cy.findByRole('link', {
            name: /Layout/,
        }).click();

        fields.createNewField({
            // This unselects home
            fieldIcons: ['Home'],
        });

        cy.findByRole('gridcell', {
            name: /newField/,
            timeout: 1000,
        }).trigger('mouseenter');

        cy.findByRole('button', {
            name: /edit-newField/,
        }).click();

        cy.findByRole('button', { name: 'Home' }).should(
            'have.attr',
            'aria-pressed',
            'false',
        );
    });

    it('should select bound icons when editing a field', () => {
        cy.findByRole('link', {
            name: /Layout/,
        }).click();

        fields.createNewField({
            fieldIcons: ['Resource'],
        });

        cy.findByRole('gridcell', {
            name: /newField/,
            timeout: 1000,
        })
            .should('be.visible')
            .then((parent) => {
                cy.findByTestId('HomeIcon', {
                    container: parent,
                    timeout: 500,
                }).should('be.visible');

                cy.findByTestId('ArticleIcon', {
                    container: parent,
                    timeout: 500,
                }).should('be.visible');
            });

        cy.findByRole('gridcell', {
            name: /newField/,
            timeout: 1000,
        }).click();

        cy.findByRole('button', { name: 'Home' }).should(
            'have.attr',
            'aria-pressed',
            'true',
        );
        cy.findByRole('button', { name: 'Resource' }).should(
            'have.attr',
            'aria-pressed',
            'true',
        );
    });
});
