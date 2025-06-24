describe('Path Management', () => {
  beforeEach(() => {
    cy.visit('/')
    cy.waitForAppLoad()
  })

  it('should add a new path', () => {
    // Click add path button
    cy.get('[title="Add Path"]').click()
    
    // Enter path name
    cy.get('input[placeholder="/new-path"]').type('/users{enter}')
    
    // Verify path appears in sidebar
    cy.get('span').contains('/users').should('be.visible')
  })

  it('should add operations to a path', () => {
    // Add path first
    cy.addPathWithOperations('/products', ['get', 'post'])
    
    // Verify operations appear
    cy.get('button').contains('GET').should('be.visible')
    cy.get('button').contains('POST').should('be.visible')
    
    // Verify operations have correct styling
    cy.get('button').contains('GET').should('have.class', 'bg-blue-100')
    cy.get('button').contains('POST').should('have.class', 'bg-green-100')
  })

  it('should edit operation details', () => {
    // Add path and operation
    cy.addPathWithOperations('/orders', ['get'])
    
    // Click on GET operation
    cy.get('button').contains('GET').click()
    
    // Verify operation editor opens
    cy.get('span').contains('GET').should('be.visible')
    cy.get('span').contains('/orders').should('be.visible')
    
    // Fill operation details
    cy.get('input[placeholder="Brief description of the operation"]')
      .type('Get all orders')
    
    cy.get('textarea[placeholder="Detailed description of the operation"]')
      .type('Retrieve a list of all orders in the system')
    
    cy.get('input[placeholder="uniqueOperationId"]')
      .type('getAllOrders')
    
    // Verify values are saved
    cy.get('input[placeholder="Brief description of the operation"]')
      .should('have.value', 'Get all orders')
  })

  it('should add parameters to an operation', () => {
    // Add path and operation
    cy.addPathWithOperations('/items', ['get'])
    cy.get('button').contains('GET').click()
    
    // Add parameter
    cy.get('[title="Add Parameter"]').click()
    
    // Fill parameter details
    cy.get('input[placeholder="Parameter Name"]').last().clear().type('limit')
    cy.get('select').contains('query').should('be.selected')
    cy.get('select').last().select('number')
    cy.get('input[type="checkbox"]').last().check()
    cy.get('input[placeholder="Parameter description"]').last().type('Maximum number of items')
    
    // Verify parameter is added
    cy.get('span').contains('limit').should('be.visible')
  })

  it('should remove operations and paths', () => {
    // Add path with operations
    cy.addPathWithOperations('/temp', ['get', 'post'])
    
    // Remove GET operation
    cy.get('button').contains('GET').parent().within(() => {
      cy.get('[title="Remove Operation"]').click()
    })
    
    // Verify GET operation is removed
    cy.get('button').contains('GET').should('not.exist')
    cy.get('button').contains('POST').should('be.visible')
    
    // Remove entire path
    cy.get('span').contains('/temp').parent().within(() => {
      cy.get('[title="Remove Path"]').click()
    })
    
    // Verify path is removed
    cy.get('span').contains('/temp').should('not.exist')
  })
})