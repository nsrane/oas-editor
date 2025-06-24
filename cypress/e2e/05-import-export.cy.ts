describe('Import/Export Functionality', () => {
  beforeEach(() => {
    cy.visit('/')
    cy.waitForAppLoad()
  })

  it('should import a valid JSON OpenAPI specification', () => {
    // Import the test API
    cy.importOpenAPISpec('test-api.json')
    
    // Verify import was successful
    cy.get('h3').contains('Test API').should('be.visible')
    cy.get('p').contains('Version 1.0.0').should('be.visible')
    
    // Verify paths were imported
    cy.get('span').contains('/users').should('be.visible')
    cy.get('span').contains('/users/{userId}').should('be.visible')
    
    // Verify schemas were imported
    cy.get('button').contains('User').should('be.visible')
    cy.get('button').contains('CreateUserRequest').should('be.visible')
  })

  it('should show import dialog and handle file selection', () => {
    // Open import dialog
    cy.get('button').contains('Import').click()
    
    // Verify dialog is open
    cy.get('h2').contains('Import OpenAPI Specification').should('be.visible')
    cy.get('p').contains('Drag and drop your OpenAPI YAML or JSON file').should('be.visible')
    
    // Verify supported formats are listed
    cy.get('p').contains('Supported formats: JSON (.json), YAML (.yaml, .yml)').should('be.visible')
    cy.get('p').contains('Maximum file size: 10MB').should('be.visible')
    
    // Close dialog
    cy.get('button[title="Close"]').click()
    cy.get('[role="dialog"]').should('not.exist')
  })

  it('should handle invalid JSON files', () => {
    // Open import dialog
    cy.get('button').contains('Import').click()
    
    // Upload invalid file
    cy.get('input[type="file"]').selectFile('cypress/fixtures/invalid-api.json', { force: true })
    
    // Verify error is shown
    cy.get('h4').contains('Import failed').should('be.visible')
    cy.get('p').contains('Failed to parse file').should('be.visible')
    
    // Verify import button is disabled
    cy.get('button').contains('Import API').should('be.disabled')
  })

  it('should show file information after selection', () => {
    // Open import dialog
    cy.get('button').contains('Import').click()
    
    // Upload valid file
    cy.get('input[type="file"]').selectFile('cypress/fixtures/test-api.json', { force: true })
    
    // Verify file info is displayed
    cy.get('h4').contains('test-api.json').should('be.visible')
    cy.get('p').should('contain', 'KB') // File size
    
    // Verify parsing success
    cy.get('h4').contains('File parsed successfully!').should('be.visible')
    cy.get('p').contains('API: Test API').should('be.visible')
    cy.get('p').contains('Version: 1.0.0').should('be.visible')
    cy.get('p').contains('Paths: 2').should('be.visible')
    cy.get('p').contains('Schemas: 2').should('be.visible')
  })
})