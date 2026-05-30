const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

// Simple session-based login (demo credentials)
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    // Demo credentials - in production, check against database
    if (username === 'admin' && password === 'admin123') {
        const token = jwt.sign(
            { username, role: 'receptionist' },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            success: true,
            token,
            message: 'Login successful'
        });
    } else {
        res.status(401).json({
            success: false,
            message: 'Invalid credentials'
        });
    }
});

router.post('/logout', (req, res) => {
    res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;