import React from 'react';
import { Shield, Lock, Key, Globe } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { LoginDialog } from './LoginDialog';

interface AuthGuardProps {
  children: React.ReactNode;
  feature?: string;
  fallback?: React.ReactNode;
}

export const AuthGuard: React.FC<AuthGuardProps> = ({ 
  children, 
  feature = "this feature",
  fallback 
}) => {
  const { authState } = useAuth();
  const [showLoginDialog, setShowLoginDialog] = React.useState(false);

  if (authState.isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading...</span>
      </div>
    );
  }

  if (!authState.isAuthenticated) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <>
        <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <Lock className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Authentication Required</h3>
          <p className="text-gray-600 text-center mb-4 max-w-md">
            Please sign in to access {feature}. Your work will be saved securely in the cloud.
          </p>
          <button
            onClick={() => setShowLoginDialog(true)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Key className="w-4 h-4 mr-2" />
            Sign In to Continue
          </button>
          
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
            <div className="flex items-center">
              <Shield className="w-4 h-4 mr-2 text-green-500" />
              Secure cloud storage
            </div>
            <div className="flex items-center">
              <Globe className="w-4 h-4 mr-2 text-blue-500" />
              Access from anywhere
            </div>
            <div className="flex items-center">
              <Key className="w-4 h-4 mr-2 text-purple-500" />
              Advanced features
            </div>
          </div>
        </div>

        <LoginDialog
          isOpen={showLoginDialog}
          onClose={() => setShowLoginDialog(false)}
        />
      </>
    );
  }

  return <>{children}</>;
};