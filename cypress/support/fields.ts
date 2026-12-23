export function setFieldLanguage(fieldName: string, languageCode: string) {
    // no settings button: a click on the card opens the field
    cy.get(`[role="gridcell"][aria-label="${fieldName}"]`).click();
    cy.get('#tab-general').click();
    cy.findByLabelText('Language').click();
    cy.get(`[data-value="${languageCode}"]`).click();
    // wait for the save itself: it can take more than a fixed delay
    cy.intercept('PATCH', '/api/field/*').as('saveField');
    cy.get('.btn-save').click();
    cy.wait('@saveField');
}

export function createNewField({
    fieldIcons = [],
}: {
    fieldIcons?: string[];
} = {}) {
    cy.findByRole('button', {
        name: /New field/,
    }).click();

    // the label input of the identity section
    cy.findAllByRole('textbox', {
        name: /Label/,
    })
        .first()
        .should('be.visible');

    if (fieldIcons.length > 0) {
        fieldIcons.forEach((label) => {
            // the icon buttons of the pages that show the field
            cy.findByRole('button', { name: label }).click();
        });
    }

    cy.findByRole('button', {
        name: /Arbitrary value/,
    }).click();

    cy.findByPlaceholderText('Enter an arbitrary value').type('FIELD');

    cy.findByRole('button', {
        name: /Save/,
    }).click();
}
