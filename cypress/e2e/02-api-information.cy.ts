describe('API Information Management', () => {
  beforeEach(() => {
    cy.visit('/')
    cy.waitForAppLoad()
  })

  it('should edit basic API information', () => {
    // Navigate to API Info
    cy.get('button').contains('API Info').click()
    
    // Update basic fields
    cy.get('input[id="title"]').clear().type('Cypress Test API')
    cy.get('input[id="version"]').clear().type('2.1.0')
    cy.get('textarea[id="description"]').clear().type('An API created during Cypress testing')
    
    // Verify changes are reflected in preview
    cy.get('h3').contains('Cypress Test API').should('be.visible')
    cy.get('p').contains('Version 2.1.0').should('be.visible')
    cy.get('p').contains('An API created during Cypress testing').should('be.visible')
  })

  it('should edit contact information', () => {
    cy.get('button').contains('API Info').click()
    
    // Fill contact information
    cy.get('input[id="contact-name"]').type('Cypress Test Team')
    cy.get('input[id="contact-email"]').type('cypress@example.com')
    cy.get('input[id="contact-url"]').type('https://cypress.example.com')
    
    // Verify values are saved
    cy.get('input[id="contact-name"]').should('have.value', 'Cypress Test Team')
    cy.get('input[id="contact-email"]').should('have.value', 'cypress@example.com')
    cy.get('input[id="contact-url"]').should('have.value', 'https://cypress.example.com')
  })

  it('should validate required fields', () => {
    cy.get('button').contains('API Info').click()
    
    // Check that fields are marked as required
    cy.get('input[id="title"]').should('have.attr', 'required')
    cy.get('input[id="version"]').should('have.attr', 'required')
  })

  it('should update preview in real-time', () => {
    cy.get('button').contains('API Info').click()
    
    // Type in title field and verify real-time update
    cy.get('input[id="title"]').clear()
    cy.get('input[id="title"]').type('R')
    cy.get('h3').contains('R').should('be.visible')
    
    cy.get('input[id="title"]').type('eal-time Update Test')
    cy.get('h3').contains('Real-time Update Test').should('be.visible')
  })
})