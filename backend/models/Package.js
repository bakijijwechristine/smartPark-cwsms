const db = require('../config/db');

class Package {
    // Create new package
    static async create(packageData) {
        const { PackageName, PackageDescription, PackagePrice } = packageData;
        
        // Validate required fields
        if (!PackageName || !PackagePrice) {
            throw new Error('Package name and price are required');
        }
        
        // Validate price
        if (isNaN(PackagePrice) || PackagePrice < 0) {
            throw new Error('Invalid package price');
        }
        
        // Check if package name already exists
        const [existing] = await db.execute(
            'SELECT PackageNumber FROM Package WHERE PackageName = ?',
            [PackageName]
        );
        
        if (existing.length > 0) {
            throw new Error('Package with this name already exists');
        }
        
        const [result] = await db.execute(
            `INSERT INTO Package (PackageName, PackageDescription, PackagePrice) 
             VALUES (?, ?, ?)`,
            [PackageName, PackageDescription, PackagePrice]
        );
        
        return {
            PackageNumber: result.insertId,
            ...packageData
        };
    }
    
    // Get all packages
    static async findAll() {
        const [rows] = await db.execute(
            'SELECT * FROM Package ORDER BY PackagePrice'
        );
        return rows;
    }
    
    // Find package by number
    static async findByNumber(packageNumber) {
        const [rows] = await db.execute(
            'SELECT * FROM Package WHERE PackageNumber = ?',
            [packageNumber]
        );
        return rows[0];
    }
    
    // Find package by name
    static async findByName(packageName) {
        const [rows] = await db.execute(
            'SELECT * FROM Package WHERE PackageName = ?',
            [packageName]
        );
        return rows[0];
    }
    
    // Update package
    static async update(packageNumber, packageData) {
        const { PackageName, PackageDescription, PackagePrice } = packageData;
        
        // Check if new name conflicts with other packages
        const [existing] = await db.execute(
            'SELECT PackageNumber FROM Package WHERE PackageName = ? AND PackageNumber != ?',
            [PackageName, packageNumber]
        );
        
        if (existing.length > 0) {
            throw new Error('Package name already exists');
        }
        
        const [result] = await db.execute(
            `UPDATE Package 
             SET PackageName = ?, PackageDescription = ?, PackagePrice = ? 
             WHERE PackageNumber = ?`,
            [PackageName, PackageDescription, PackagePrice, packageNumber]
        );
        
        if (result.affectedRows === 0) {
            throw new Error('Package not found');
        }
        
        return { PackageNumber: packageNumber, ...packageData };
    }
    
    // Delete package
    static async delete(packageNumber) {
        // Check if package is used in any service record
        const [services] = await db.execute(
            'SELECT COUNT(*) as count FROM ServicePackage WHERE PackageNumber = ?',
            [packageNumber]
        );
        
        if (services[0].count > 0) {
            throw new Error('Cannot delete package that has been used in services');
        }
        
        const [result] = await db.execute(
            'DELETE FROM Package WHERE PackageNumber = ?',
            [packageNumber]
        );
        
        if (result.affectedRows === 0) {
            throw new Error('Package not found');
        }
        
        return true;
    }
    
    // Get package popularity (most used packages)
    static async getPopularity() {
        const [rows] = await db.execute(
            `SELECT p.PackageName, p.PackagePrice, COUNT(sp.RecordNumber) as usage_count
             FROM Package p
             LEFT JOIN ServicePackage sp ON p.PackageNumber = sp.PackageNumber
             GROUP BY p.PackageNumber
             ORDER BY usage_count DESC`
        );
        return rows;
    }
    
    // Calculate revenue by package
    static async getRevenueByPackage() {
        const [rows] = await db.execute(
            `SELECT p.PackageName, COUNT(sp.RecordNumber) as total_services,
                    SUM(p.PackagePrice) as total_revenue
             FROM Package p
             JOIN ServicePackage sp ON p.PackageNumber = sp.PackageNumber
             GROUP BY p.PackageNumber
             ORDER BY total_revenue DESC`
        );
        return rows;
    }
}

module.exports = Package;