const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection test function
async function testDatabaseConnection() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'CWSMS'
        });
        
        console.log('✅ Database connected successfully!');
        console.log(`📊 Database: ${process.env.DB_NAME || 'CWSMS'}`);
        
        // Test query to verify tables exist
        const [tables] = await connection.execute('SHOW TABLES');
        console.log(`📋 Tables found: ${tables.length}`);
        
        // Show table names
        tables.forEach(table => {
            const tableName = Object.values(table)[0];
            console.log(`   - ${tableName}`);
        });
        
        await connection.end();
        return true;
    } catch (error) {
        console.error('❌ Database connection failed!');
        console.error(`   Error: ${error.message}`);
        console.log('\n💡 Please check:');
        console.log('   1. Is MySQL running?');
        console.log('   2. Does database "CWSMS" exist?');
        console.log('   3. Are credentials correct in .env file?');
        return false;
    }
}

// Import routes
const carRoutes = require('./routes/carRoutes');
const packageRoutes = require('./routes/packageRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const authRoutes = require('./routes/authRoutes');

// Use routes
app.use('/api/cars', carRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/auth', authRoutes);

// Default route
app.get('/', (req, res) => {
    res.json({
        message: 'CWSMS API is running',
        endpoints: {
            cars: '/api/cars',
            packages: '/api/packages',
            services: '/api/services',
            payments: '/api/payments',
            auth: '/api/auth'
        }
    });
});

const PORT = process.env.PORT || 5000;

// Start server after checking database
app.listen(PORT, async () => {
    console.log(`\n🚀 Server running on port ${PORT}`);
    console.log(`🔗 API available at http://localhost:${PORT}\n`);
    
    // Test database connection
    await testDatabaseConnection();
    
    console.log(`\n✨ Ready to accept requests!`);
});