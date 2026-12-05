export function setFieldLanguage(fieldName: string, languageCode: string) {
    cy.contains('p', fieldName).trigger('mouseenter');
    cy.get(
        `[aria-label="edit-${fieldName}"] > [data-testid="SettingsIcon"]`,
    ).click();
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

    // the title of the page and the identity section both edit the label
    cy.findAllByRole('textbox', {
        name: /Label/,
    })
        .first()
        .should('be.visible');

    if (fieldIcons.length > 0) {
        fieldIcons.forEach((label) => {
            // the chips of the pages that show the field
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
