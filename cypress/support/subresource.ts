const defaultSubresource = {
    name: 'Animals',
    path: 'most_found_animal_species',
    identifier: 'id',
};

export const addField = (name, label, save = true) => {
    // no .field-grid yet: a page without field shows an empty state
    cy.contains('button', 'New field').click();

    cy.get('.wizard').should('exist');

    cy.get('.wizard').find(`input[name="label"]`).first().clear().type(label);

    cy.contains('Existing Column(s)').click();
    cy.get('[data-testid="source-value-from-columns"]').click();

    cy.get('[role="listbox"]').contains(name).click();

    if (save) {
        cy.get('.wizard').find('.btn-save').click();

        cy.get('.wizard').should('not.exist');

        cy.contains('button', 'Preview').click();
        cy.contains('.publication-excerpt-column', label).should('exist');
    }
};

const chooseOption = (label: string, option: string) => {
    cy.findByRole('combobox', { name: label }).click();
    // the list opens outside the dialog the caller is within
    cy.get('body', { withinSubject: null })
        .findByRole('listbox')
        .findAllByRole('option')
        .filter(`:contains("${option}")`)
        .first()
        .click();
};

// From the sidebar accordion, opened by the caller. Unless keepDefaults,
// untick the fields the panel would create, so that the test adds its own
export const createSubresource = (
    subresource = defaultSubresource,
    { keepDefaults = false } = {},
) => {
    cy.get('.sidebar')
        .findAllByRole('button', { name: 'New subresource' })
        .first()
        .click();

    cy.findByRole('dialog', { name: 'New subresource' }).within(() => {
        chooseOption('Column', subresource.path);
        cy.findByLabelText('Name *').clear().type(subresource.name);
        chooseOption('Identifier', subresource.identifier);
        if (!keepDefaults) {
            cy.findAllByRole('checkbox').uncheck();
        }
        cy.contains('button', 'Create').click();
    });

    cy.findByRole('dialog').should('not.exist');
    cy.url().should('match', /\/display\/document\/subresource\/[0-9a-f]{24}$/);
    cy.get('.sidebar').contains('a', subresource.name).should('be.visible');
};
