describe('Application Initialization', () => {
  beforeEach(() => {
    cy.visit('/')
  })

  it('should load the application successfully', () => {
    cy.waitForAppLoad()
    
    // Check main layout elements
    cy.get('h2').contains('API Structure').should('be.visible')
    cy.get('h2').contains('Preview').should('be.visible')
    
    // Check sidebar sections
    cy.get('button').contains('API Info').should('be.visible')
    cy.get('button').contains('Paths').should('be.visible')
    cy.get('button').contains('Schemas').should('be.visible')
    
    // Check default welcome message
    cy.get('p').contains('Welcome to the Visual API Editor').should('be.visible')
  })

  it('should display default API information', () => {
    cy.waitForAppLoad()
    
    // Click on API Info
    cy.get('button').contains('API Info').click()
    
    // Check default values
    cy.get('input[id="title"]').should('have.value', 'My API')
    cy.get('input[id="version"]').should('have.value', '1.0.0')
    cy.get('textarea[id="description"]').should('have.value', 'A sample API')
  })

  it('should have responsive layout', () => {
    cy.waitForAppLoad()
    
    // Test different viewport sizes
    cy.viewport(1920, 1080)
    cy.get('[class*="flex"]').should('be.visible')
    
    cy.viewport(1280, 720)
    cy.get('[class*="flex"]').should('be.visible')
    
    cy.viewport(768, 1024)
    cy.get('[class*="flex"]').should('be.visible')
  })
})