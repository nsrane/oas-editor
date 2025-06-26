import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { User, AuthState } from '../types/auth';
import { exchangeCodeForToken, getUserProfile, verifyOAuthState } from '../utils/oauth';

const AUTH_STORAGE_KEY = 'openapi_editor_auth';

// Create auth context
export const AuthContext = createContext<{
  authState: AuthState;
  login: (provider: 'google' | 'github') => void;
  logout: () => void;
  handleOAuthCallback: (provider: 'google' | 'github', code: string, state?: string) => Promise<void>;
} | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const useAuthProvider = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null
  });

  // Load user from localStorage on mount
  useEffect(() => {
    const loadStoredAuth = () => {
      try {
        const stored = localStorage.getItem(AUTH_STORAGE_KEY);
        if (stored) {
          const user: User = JSON.parse(stored);
          setAuthState({
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null
          });
        } else {
          setAuthState(prev => ({ ...prev, isLoading: false }));
        }
      } catch (error) {
        console.error('Failed to load stored auth:', error);
        localStorage.removeItem(AUTH_STORAGE_KEY);
        setAuthState(prev => ({ ...prev, isLoading: false }));
      }
    };

    loadStoredAuth();
  }, []);

  // Save user to localStorage
  const saveAuth = useCallback((user: User) => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('Failed to save auth:', error);
    }
  }, []);

  // Clear auth from localStorage
  const clearAuth = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }, []);

  // Login function - redirects to OAuth provider
  const login = useCallback((provider: 'google' | 'github') => {
    setAuthState(prev => ({ ...prev, error: null }));
    
    try {
      const { OAUTH_PROVIDERS, OAUTH_CONFIG, generateRandomState, storeOAuthState } = require('../utils/oauth');
      
      const providerConfig = OAUTH_PROVIDERS.find(p => p.id === provider);
      const config = OAUTH_CONFIG[provider];
      
      if (!providerConfig || !config.clientId) {
        throw new Error(`OAuth not configured for ${provider}`);
      }

      const state = generateRandomState();
      storeOAuthState(state);
      
      const authUrl = providerConfig.getAuthUrl(config);
      window.location.href = authUrl;
    } catch (error) {
      setAuthState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Login failed'
      }));
    }
  }, []);

  // Handle OAuth callback
  const handleOAuthCallback = useCallback(async (
    provider: 'google' | 'github',
    code: string,
    state?: string
  ) => {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Verify state parameter for security
      if (state && !verifyOAuthState(state)) {
        throw new Error('Invalid OAuth state parameter');
      }

      // Exchange code for access token
      const tokenData = await exchangeCodeForToken(provider, code);
      
      // Get user profile
      const profile = await getUserProfile(provider, tokenData.access_token);
      
      // Create user object
      const user: User = {
        id: profile.id || profile.sub,
        email: profile.email,
        name: profile.name || profile.login,
        avatar: profile.picture || profile.avatar_url,
        provider,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token
      };

      // Save and set auth state
      saveAuth(user);
      setAuthState({
        user,
        isAuthenticated: true,
        isLoading: false,
        error: null
      });

    } catch (error) {
      console.error('OAuth callback error:', error);
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Authentication failed'
      });
    }
  }, [saveAuth]);

  // Logout function
  const logout = useCallback(() => {
    clearAuth();
    setAuthState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null
    });
  }, [clearAuth]);

  return {
    authState,
    login,
    logout,
    handleOAuthCallback
  };
};