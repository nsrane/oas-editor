/// <reference types="cypress" />

// Custom commands for OpenAPI Visual Editor testing

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Custom command to select DOM element by data-cy attribute.
       * @example cy.dataCy('greeting')
       */
      dataCy(value: string): Chainable<JQuery<HTMLElement>>
      
      /**
       * Custom command to wait for the application to be fully loaded
       */
      waitForAppLoad(): Chainable<void>
      
      /**
       * Custom command to create a basic API structure
       */
      createBasicAPI(): Chainable<void>
      
      /**
       * Custom command to import an OpenAPI specification
       */
      importOpenAPISpec(fixture: string): Chainable<void>
      
      /**
       * Custom command to add a path with operations
       */
      addPathWithOperations(path: string, operations: string[]): Chainable<void>
      
      /**
       * Custom command to add a schema
       */
      addSchema(name: string, properties: Record<string, any>): Chainable<void>

      /**
       * Custom command to mock Google OAuth login
       */
      loginByGoogle(user?: any): Chainable<void>

      /**
       * Custom command to mock GitHub OAuth login
       */
      loginByGitHub(user?: any): Chainable<void>
    }
  }
}

// Select by data-cy attribute
Cypress.Commands.add('dataCy', (value) => {
  return cy.get(`[data-cy=${value}]`)
})

// Wait for application to load
Cypress.Commands.add('waitForAppLoad', () => {
  cy.get('[data-testid="app-container"]', { timeout: 10000 }).should('be.visible')
  cy.get('h2').contains('API Structure').should('be.visible')
  cy.get('h2').contains('Preview').should('be.visible')
})

// Create basic API structure
Cypress.Commands.add('createBasicAPI', () => {
  // Update API info
  cy.get('button').contains('API Info').click()
  cy.get('input[id="title"]').clear().type('Test API')
  cy.get('input[id="version"]').clear().type('1.0.0')
  cy.get('textarea[id="description"]').clear().type('A test API for Cypress testing')
  
  // Add a path
  cy.get('[title="Add Path"]').click()
  cy.get('input[placeholder="/new-path"]').type('/users{enter}')
  
  // Add GET operation
  cy.get('button').contains('+ GET').click()
  
  // Add operation details
  cy.get('input[placeholder="Brief description of the operation"]')
    .type('Get all users')
})

// Import OpenAPI specification
Cypress.Commands.add('importOpenAPISpec', (fixture) => {
  cy.get('button').contains('Import').click()
  cy.get('input[type="file"]').selectFile(`cypress/fixtures/${fixture}`, { force: true })
  cy.get('button').contains('Import API').should('be.enabled').click()
  cy.get('[role="dialog"]').should('not.exist')
})

// Add path with operations
Cypress.Commands.add('addPathWithOperations', (path, operations) => {
  // Add path
  cy.get('[title="Add Path"]').click()
  cy.get('input[placeholder="/new-path"]').type(`${path}{enter}`)
  
  // Expand path
  cy.get('span').contains(path).parent().find('svg').first().click()
  
  // Add operations
  operations.forEach(operation => {
    cy.get('button').contains(`+ ${operation.toUpperCase()}`).click()
  })
})

// Add schema
Cypress.Commands.add('addSchema', (name, properties) => {
  // Add schema
  cy.get('[title="Add Schema"]').click()
  cy.get('input[placeholder="SchemaName"]').type(`${name}{enter}`)
  
  // Select schema
  cy.get('button').contains(name).click()
  
  // Add properties
  Object.entries(properties).forEach(([propName, propType]) => {
    cy.get('[title="Add Property"]').click()
    cy.get('input[placeholder="Property Name"]').last().clear().type(propName)
    cy.get('select').last().select(propType as string)
  })
})

// Mock Google OAuth login
Cypress.Commands.add('loginByGoogle', (user = {}) => {
  const mockUser = {
    id: '12345',
    email: 'test.user@example.com',
    name: 'Test User',
    picture: 'https://via.placeholder.com/150',
    ...user
  };

  // Intercept token exchange
  cy.intercept('POST', '/api/auth/token', {
    statusCode: 200,
    body: {
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      expires_in: 3600,
    },
  }).as('googleTokenExchange');

  // Intercept user profile fetch
  cy.intercept('GET', '/api/auth/user/google', {
    statusCode: 200,
    body: mockUser,
  }).as('googleUserProfile');

  // Simulate callback URL
  cy.visit('/auth/callback/google?code=mock-code&state=mock-state');
  cy.wait('@googleUserProfile');
});

// Mock GitHub OAuth login
Cypress.Commands.add('loginByGitHub', (user = {}) => {
  const mockUser = {
    id: '67890',
    email: 'github.user@example.com',
    login: 'GitHub User',
    avatar_url: 'https://via.placeholder.com/150',
    ...user
  };

  // Intercept token exchange
  cy.intercept('POST', '/api/auth/token', {
    statusCode: 200,
    body: {
      access_token: 'mock-access-token-github',
    },
  }).as('githubTokenExchange');

  // Intercept user profile fetch
  cy.intercept('GET', '/api/auth/user/github', {
    statusCode: 200,
    body: mockUser,
  }).as('githubUserProfile');

  // Simulate callback URL
  cy.visit('/auth/callback/github?code=mock-code&state=mock-state');
  cy.wait('@githubUserProfile');
});