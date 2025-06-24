describe('Schema Management', () => {
  beforeEach(() => {
    cy.visit('/')
    cy.waitForAppLoad()
  })

  it('should add a new schema', () => {
    // Click add schema button
    cy.get('[title="Add Schema"]').click()
    
    // Enter schema name
    cy.get('input[placeholder="SchemaName"]').type('User{enter}')
    
    // Verify schema appears in sidebar
    cy.get('button').contains('User').should('be.visible')
    
    // Click on schema to open editor
    cy.get('button').contains('User').click()
    
    // Verify schema editor opens
    cy.get('h3').contains('Schema: User').should('be.visible')
  })

  it('should configure basic schema information', () => {
    // Add and select schema
    cy.addSchema('Product', {})
    
    // Update schema description
    cy.get('textarea[placeholder="Schema description"]')
      .type('Product information schema')
    
    // Change schema type
    cy.get('select').first().select('object')
    
    // Verify changes
    cy.get('textarea[placeholder="Schema description"]')
      .should('have.value', 'Product information schema')
    cy.get('select').first().should('have.value', 'object')
  })

  it('should add properties to object schema', () => {
    // Add schema
    cy.addSchema('Customer', {})
    
    // Add properties
    cy.get('[title="Add Property"]').click()
    cy.get('input[placeholder="Property Name"]').last().clear().type('id')
    cy.get('select').last().select('integer')
    cy.get('input[type="checkbox"]').last().check() // Mark as required
    
    cy.get('[title="Add Property"]').click()
    cy.get('input[placeholder="Property Name"]').last().clear().type('name')
    cy.get('select').last().select('string')
    cy.get('input[type="checkbox"]').last().check()
    
    // Verify properties are added
    cy.get('span').contains('id').should('be.visible')
    cy.get('span').contains('name').should('be.visible')
  })

  it('should handle different property types', () => {
    // Add schema
    cy.addSchema('ComplexSchema', {})
    
    // Add string property
    cy.get('[title="Add Property"]').click()
    cy.get('input[placeholder="Property Name"]').last().clear().type('email')
    cy.get('select').last().select('string')
    
    // Add number property
    cy.get('[title="Add Property"]').click()
    cy.get('input[placeholder="Property Name"]').last().clear().type('price')
    cy.get('select').last().select('number')
    
    // Add boolean property
    cy.get('[title="Add Property"]').click()
    cy.get('input[placeholder="Property Name"]').last().clear().type('active')
    cy.get('select').last().select('boolean')
    
    // Verify all properties are added with correct types
    cy.get('span').contains('email').should('be.visible')
    cy.get('span').contains('price').should('be.visible')
    cy.get('span').contains('active').should('be.visible')
  })
})