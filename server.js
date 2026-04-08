const express = require('express');
const { GoogleAuth } = require('google-auth-library');

const app = express();
const PORT = 3000;

// Load Google Service Account
const auth = new GoogleAuth({
    keyFile: './service-account.json',
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
});

// In-memory cache
let cachedToken = null;
let expiryTime = 0;

// Generate / reuse token
async function getAccessToken() {
    const now = Date.now();

    // Reuse token if valid (1 min buffer)
    if (cachedToken && now < expiryTime - 60000) {
        return cachedToken;
    }

    const client = await auth.getClient();
    const tokenResponse = await client.getAccessToken();

    const token = tokenResponse.token;

    if (!token) {
        throw new Error('No access token received');
    }

    // Cache token (~1 hour)
    expiryTime = now + 3600 * 1000;
    cachedToken = token;

    return token;
}

// 🔑 Token endpoint (MAIN)
app.get('/token', async (req, res) => {
    try {
        console.log('🔥 Token request received');

        const token = await getAccessToken();

        console.log('✅ Token generated');

        res.json({
            access_token: token,
        });

    } catch (err) {
        console.error('❌ ERROR:', err.message);
        res.status(500).json({ error: 'Failed to generate token' });
    }
});

// 🧪 Health check endpoint
app.get('/', (req, res) => {
    res.send('Auth server is running 🚀');
});

// Start server
app.listen(PORT, () => {
    console.log(`✅ Auth server running on http://localhost:${PORT}`);
});