import React, { useState } from 'react';
import { Globe, User, LogIn } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { UserMenu } from './auth/UserMenu';
import { LoginDialog } from './auth/LoginDialog';

export const Header: React.FC = () => {
  const { authState } = useAuth();
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Globe className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">OpenAPI Visual Editor</h1>
              <p className="text-sm text-gray-600">Design and document your APIs visually</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {authState.isAuthenticated ? (
              <UserMenu />
            ) : (
              <button
                onClick={() => setShowLoginDialog(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <LoginDialog
        isOpen={showLoginDialog}
        onClose={() => setShowLoginDialog(false)}
      />
    </>
  );
};