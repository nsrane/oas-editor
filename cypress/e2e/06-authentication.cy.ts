describe('Authentication', () => {
  it('should have a login button when not authenticated', () => {
    cy.visit('/');
    cy.get('button').contains('Sign In').should('be.visible');
  });

  it('should allow a user to log in with Google', () => {
    // Mock the OAuth state that would be stored in sessionStorage
    cy.window().then((win) => {
      win.sessionStorage.setItem('oauth_state', 'mock-state');
    });

    cy.loginByGoogle({ name: 'Google User' });

    // Wait for authentication to complete and redirect
    cy.waitForAppLoad();

    // Check for user menu and correct name
    cy.get('[data-testid="user-menu-button"]').should('be.visible').click();
    cy.get('[data-testid="user-menu-name"]').should('contain', 'Google User');

    // Check that Sign In button is gone
    cy.get('button').contains('Sign In').should('not.exist');
  });

  it('should allow a user to log in with GitHub', () => {
    // Mock the OAuth state that would be stored in sessionStorage
    cy.window().then((win) => {
      win.sessionStorage.setItem('oauth_state', 'mock-state');
    });

    cy.loginByGitHub({ login: 'GitHub User' });

    // Wait for authentication to complete and redirect
    cy.waitForAppLoad();

    // Check for user menu and correct name
    cy.get('[data-testid="user-menu-button"]').should('be.visible').click();
    cy.get('[data-testid="user-menu-name"]').should('contain', 'GitHub User');

    // Check that Sign In button is gone
    cy.get('button').contains('Sign In').should('not.exist');
  });

  it('should allow a logged-in user to log out', () => {
    // Log in first
    cy.window().then((win) => {
      win.sessionStorage.setItem('oauth_state', 'mock-state');
    });
    cy.loginByGoogle();
    cy.waitForAppLoad();

    // Log out
    cy.get('[data-testid="user-menu-button"]').click();
    cy.get('[data-testid="logout-button"]').click();

    // Verify logout
    cy.get('button').contains('Sign In').should('be.visible');
    cy.get('[data-testid="user-menu-button"]').should('not.exist');

    // Verify that localStorage is cleared
    cy.window().its('localStorage.openapi_editor_auth').should('be.undefined');
  });
});
