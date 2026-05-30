const mysql = require('mysql2/promise');

async function testConnection() {
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '', // Your MySQL password
            database: 'CWSMS'
        });
        
        console.log('✅ Database connected successfully!');
        
        // Test query
        const [rows] = await connection.execute('SELECT * FROM Package');
        console.log('📦 Packages in database:', rows);
        
        await connection.end();
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.log('\n📝 Please check:');
        console.log('1. Is MySQL running?');
        console.log('2. Does database "CWSMS" exist?');
        console.log('3. Are credentials correct in .env file?');
    }
}

testConnection();