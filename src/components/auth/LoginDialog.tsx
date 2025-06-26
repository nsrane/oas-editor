import React, { useState } from 'react';
import { X, AlertCircle, Loader2, Shield, Key, Globe } from 'lucide-react';
import { OAUTH_PROVIDERS, OAUTH_CONFIG } from '../../utils/oauth';
import { useAuth } from '../../hooks/useAuth';

interface LoginDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginDialog: React.FC<LoginDialogProps> = ({ isOpen, onClose }) => {
  const { authState, login } = useAuth();
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleProviderLogin = (providerId: 'google' | 'github') => {
    setSelectedProvider(providerId);
    login(providerId);
  };

  const isConfigured = (providerId: 'google' | 'github') => {
    return Boolean(OAUTH_CONFIG[providerId].clientId);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center">
            <Shield className="w-5 h-5 mr-2 text-blue-600" />
            Sign In
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Close"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="text-center mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Welcome to OpenAPI Visual Editor
            </h3>
            <p className="text-gray-600 text-sm">
              Sign in to save your API specifications, sync across devices, and access advanced features.
            </p>
          </div>

          {/* OAuth Providers */}
          <div className="space-y-3">
            {OAUTH_PROVIDERS.map((provider) => {
              const configured = isConfigured(provider.id);
              const isLoading = selectedProvider === provider.id && authState.isLoading;
              
              return (
                <button
                  key={provider.id}
                  onClick={() => handleProviderLogin(provider.id)}
                  disabled={!configured || isLoading || authState.isLoading}
                  className={`w-full flex items-center justify-center px-4 py-3 border border-transparent rounded-lg text-white font-medium transition-colors ${
                    configured 
                      ? `${provider.color} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`
                      : 'bg-gray-300 cursor-not-allowed'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <span className="text-lg mr-2">{provider.icon}</span>
                      Continue with {provider.name}
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* Configuration Notice */}
          {!OAUTH_CONFIG.google.clientId && !OAUTH_CONFIG.github.clientId && (
            <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-yellow-600 mr-2" />
                <div className="text-sm">
                  <p className="font-medium text-yellow-800">OAuth Not Configured</p>
                  <p className="text-yellow-700 mt-1">
                    Set up OAuth credentials in your environment variables to enable authentication.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Error Display */}
          {authState.error && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
                <span className="text-sm text-red-800">{authState.error}</span>
              </div>
            </div>
          )}

          {/* Features */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-3">With an account you get:</h4>
            <ul className="text-sm text-gray-600 space-y-2">
              <li className="flex items-center">
                <Key className="w-4 h-4 mr-2 text-blue-500" />
                Save and sync your API specifications
              </li>
              <li className="flex items-center">
                <Globe className="w-4 h-4 mr-2 text-green-500" />
                Access from any device
              </li>
              <li className="flex items-center">
                <Shield className="w-4 h-4 mr-2 text-purple-500" />
                Secure cloud storage
              </li>
            </ul>
          </div>

          {/* Privacy Notice */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              By signing in, you agree to our Terms of Service and Privacy Policy. 
              We only access basic profile information and never share your data.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};