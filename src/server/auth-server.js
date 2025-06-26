import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';

const app = express();
const PORT = process.env.AUTH_PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());

// OAuth configuration
const OAUTH_CONFIG = {
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    tokenUrl: 'https://oauth2.googleapis.com/token',
    userInfoUrl: 'https://www.googleapis.com/oauth2/v2/userinfo'
  },
  github: {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    tokenUrl: 'https://github.com/login/oauth/access_token',
    userInfoUrl: 'https://api.github.com/user'
  }
};

// Exchange authorization code for access token
app.post('/api/auth/token', async (req, res) => {
  try {
    const { provider, code, redirectUri } = req.body;
    
    if (!['google', 'github'].includes(provider)) {
      return res.status(400).json({ error: 'Invalid provider' });
    }
    
    const config = OAUTH_CONFIG[provider];
    if (!config.clientId || !config.clientSecret) {
      return res.status(500).json({ error: `${provider} OAuth not configured` });
    }
    
    // Prepare token request
    const tokenParams = {
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: redirectUri
    };
    
    if (provider === 'google') {
      tokenParams.grant_type = 'authorization_code';
    }
    
    // Exchange code for token
    const tokenResponse = await fetch(config.tokenUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams(tokenParams)
    });
    
    if (!tokenResponse.ok) {
      throw new Error(`Token exchange failed: ${tokenResponse.statusText}`);
    }
    
    const tokenData = await tokenResponse.json();
    
    if (tokenData.error) {
      throw new Error(`OAuth error: ${tokenData.error_description || tokenData.error}`);
    }
    
    res.json(tokenData);
    
  } catch (error) {
    console.error('Token exchange error:', error);
    res.status(500).json({ 
      error: 'Token exchange failed',
      message: error.message 
    });
  }
});

// Get user profile
app.get('/api/auth/user/:provider', async (req, res) => {
  try {
    const { provider } = req.params;
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }
    
    const accessToken = authHeader.substring(7);
    const config = OAUTH_CONFIG[provider];
    
    if (!config) {
      return res.status(400).json({ error: 'Invalid provider' });
    }
    
    const userResponse = await fetch(config.userInfoUrl, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      }
    });
    
    if (!userResponse.ok) {
      throw new Error(`User info request failed: ${userResponse.statusText}`);
    }
    
    const userData = await userResponse.json();
    res.json(userData);
    
  } catch (error) {
    console.error('User info error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch user info',
      message: error.message 
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    providers: {
      google: Boolean(OAUTH_CONFIG.google.clientId),
      github: Boolean(OAUTH_CONFIG.github.clientId)
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🔐 Auth Server running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
  
  // Log configuration status
  console.log('\n📊 OAuth Configuration:');
  console.log(`  Google: ${OAUTH_CONFIG.google.clientId ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`  GitHub: ${OAUTH_CONFIG.github.clientId ? '✅ Configured' : '❌ Not configured'}`);
  
  if (!OAUTH_CONFIG.google.clientId && !OAUTH_CONFIG.github.clientId) {
    console.log('\n⚠️  No OAuth providers configured. Set environment variables:');
    console.log('   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET');
    console.log('   GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET');
  }
});

export default app;