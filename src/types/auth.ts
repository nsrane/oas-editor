export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  provider: 'google' | 'github';
  accessToken?: string;
  refreshToken?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface OAuthConfig {
  google: {
    clientId: string;
    redirectUri: string;
  };
  github: {
    clientId: string;
    redirectUri: string;
  };
}

export interface OAuthProvider {
  id: 'google' | 'github';
  name: string;
  icon: string;
  color: string;
  getAuthUrl: (config: OAuthConfig[keyof OAuthConfig], state: string) => string;
}