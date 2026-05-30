const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

class User {
    // Create new user (admin functionality)
    static async create(userData) {
        const { username, password, email, role = 'receptionist' } = userData;
        
        // Validate required fields
        if (!username || !password) {
            throw new Error('Username and password are required');
        }
        
        // Check if user exists
        const [existing] = await db.execute(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );
        
        if (existing.length > 0) {
            throw new Error('Username or email already exists');
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const [result] = await db.execute(
            `INSERT INTO users (username, password, email, role, created_at) 
             VALUES (?, ?, ?, ?, NOW())`,
            [username, hashedPassword, email, role]
        );
        
        return {
            id: result.insertId,
            username,
            email,
            role
        };
    }
    
    // Authenticate user
    static async authenticate(username, password) {
        // For demo purposes with hardcoded admin
        if (username === 'admin' && password === 'admin123') {
            const token = jwt.sign(
                { username: 'admin', role: 'admin', id: 1 },
                process.env.JWT_SECRET || 'secret_key',
                { expiresIn: '24h' }
            );
            
            return {
                success: true,
                token,
                user: {
                    id: 1,
                    username: 'admin',
                    role: 'admin'
                }
            };
        }
        
        // For database users (if you have users table)
        const [users] = await db.execute(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );
        
        if (users.length === 0) {
            throw new Error('Invalid username or password');
        }
        
        const user = users[0];
        const isValidPassword = await bcrypt.compare(password, user.password);
        
        if (!isValidPassword) {
            throw new Error('Invalid username or password');
        }
        
        const token = jwt.sign(
            { username: user.username, role: user.role, id: user.id },
            process.env.JWT_SECRET || 'secret_key',
            { expiresIn: '24h' }
        );
        
        return {
            success: true,
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        };
    }
    
    // Verify token
    static verifyToken(token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_key');
            return decoded;
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    }
    
    // Get user by ID
    static async findById(id) {
        const [rows] = await db.execute(
            'SELECT id, username, email, role, created_at FROM users WHERE id = ?',
            [id]
        );
        return rows[0];
    }
    
    // Update user password
    static async updatePassword(userId, oldPassword, newPassword) {
        const user = await this.findById(userId);
        if (!user) {
            throw new Error('User not found');
        }
        
        const [dbUser] = await db.execute(
            'SELECT password FROM users WHERE id = ?',
            [userId]
        );
        
        const isValid = await bcrypt.compare(oldPassword, dbUser[0].password);
        if (!isValid) {
            throw new Error('Current password is incorrect');
        }
        
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        await db.execute(
            'UPDATE users SET password = ? WHERE id = ?',
            [hashedPassword, userId]
        );
        
        return true;
    }
    
    // Logout (invalidate token - client side)
    static async logout(token) {
        // In a production app, you might add token to blacklist
        // For now, just return success
        return true;
    }
}

module.exports = User;