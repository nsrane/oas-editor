import { OAuthConfig, OAuthProvider } from '../types/auth';

// OAuth configuration - these should be set via environment variables
export const OAUTH_CONFIG: OAuthConfig = {
  google: {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    redirectUri: `${window.location.origin}/auth/callback/google`
  },
  github: {
    clientId: import.meta.env.VITE_GITHUB_CLIENT_ID || '',
    redirectUri: `${window.location.origin}/auth/callback/github`
  }
};

export const OAUTH_PROVIDERS: OAuthProvider[] = [
  {
    id: 'google',
    name: 'Google',
    icon: '🔍',
    color: 'bg-red-600 hover:bg-red-700',
    getAuthUrl: (config) => {
      const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        access_type: 'offline',
        prompt: 'consent'
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    }
  },
  {
    id: 'github',
    name: 'GitHub',
    icon: '🐙',
    color: 'bg-gray-800 hover:bg-gray-900',
    getAuthUrl: (config) => {
      const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        scope: 'user:email',
        state: generateRandomState()
      });
      return `https://github.com/login/oauth/authorize?${params.toString()}`;
    }
  }
];

// Generate random state for OAuth security
export const generateRandomState = (): string => {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
};

// Store state in sessionStorage for verification
export const storeOAuthState = (state: string): void => {
  sessionStorage.setItem('oauth_state', state);
};

// Verify OAuth state
export const verifyOAuthState = (state: string): boolean => {
  const storedState = sessionStorage.getItem('oauth_state');
  sessionStorage.removeItem('oauth_state');
  return storedState === state;
};

// Exchange authorization code for access token
export const exchangeCodeForToken = async (
  provider: 'google' | 'github',
  code: string
): Promise<any> => {
  const response = await fetch('/api/auth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      provider,
      code,
      redirectUri: OAUTH_CONFIG[provider].redirectUri
    })
  });

  if (!response.ok) {
    throw new Error('Failed to exchange code for token');
  }

  return response.json();
};

// Get user profile from provider
export const getUserProfile = async (
  provider: 'google' | 'github',
  accessToken: string
): Promise<any> => {
  let profileUrl: string;
  
  switch (provider) {
    case 'google':
      profileUrl = 'https://www.googleapis.com/oauth2/v2/userinfo';
      break;
    case 'github':
      profileUrl = 'https://api.github.com/user';
      break;
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }

  const response = await fetch(profileUrl, {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch user profile');
  }

  return response.json();
};