import React from 'react';
import { Crown, Zap, Star } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { LoginDialog } from './LoginDialog';

interface FeatureGateProps {
  children: React.ReactNode;
  feature: string;
  description: string;
  icon?: React.ReactNode;
  premium?: boolean;
}

export const FeatureGate: React.FC<FeatureGateProps> = ({ 
  children, 
  feature,
  description,
  icon,
  premium = false
}) => {
  const { authState } = useAuth();
  const [showLoginDialog, setShowLoginDialog] = React.useState(false);

  if (authState.isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="relative">
        {/* Blurred content */}
        <div className="filter blur-sm pointer-events-none select-none">
          {children}
        </div>
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center">
          <div className="text-center p-6 max-w-sm">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
              {icon || <Zap className="w-6 h-6 text-white" />}
            </div>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {premium && <Crown className="w-4 h-4 inline mr-1 text-yellow-500" />}
              {feature}
            </h3>
            
            <p className="text-gray-600 text-sm mb-4">{description}</p>
            
            <button
              onClick={() => setShowLoginDialog(true)}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all transform hover:scale-105"
            >
              <Star className="w-4 h-4 inline mr-1" />
              Unlock Feature
            </button>
          </div>
        </div>
      </div>

      <LoginDialog
        isOpen={showLoginDialog}
        onClose={() => setShowLoginDialog(false)}
      />
    </>
  );
};