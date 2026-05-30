const express = require('express');
const router = express.Router();
const db = require('../config/db');

// CREATE - Add new package (Insert operation)
router.post('/', async (req, res) => {
    try {
        const { PackageName, PackageDescription, PackagePrice } = req.body;
        
        // Validate required fields
        if (!PackageName || !PackagePrice) {
            return res.status(400).json({
                success: false,
                message: 'Package name and price are required'
            });
        }
        
        // Validate price
        if (isNaN(PackagePrice) || PackagePrice < 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid package price'
            });
        }
        
        // Check if package name already exists
        const [existing] = await db.execute(
            'SELECT PackageNumber FROM Package WHERE PackageName = ?',
            [PackageName]
        );
        
        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Package with this name already exists'
            });
        }
        
        // Insert new package
        const [result] = await db.execute(
            'INSERT INTO Package (PackageName, PackageDescription, PackagePrice) VALUES (?, ?, ?)',
            [PackageName, PackageDescription, PackagePrice]
        );
        
        res.status(201).json({
            success: true,
            message: 'Package added successfully',
            data: {
                PackageNumber: result.insertId,
                PackageName,
                PackageDescription,
                PackagePrice
            }
        });
    } catch (error) {
        console.error('Error creating package:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// READ - Get all packages (Retrieve operation)
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM Package ORDER BY PackagePrice'
        );
        
        res.json({
            success: true,
            data: rows,
            count: rows.length
        });
    } catch (error) {
        console.error('Error fetching packages:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch packages',
            error: error.message
        });
    }
});

// READ - Get single package by ID
router.get('/:packageNumber', async (req, res) => {
    try {
        const { packageNumber } = req.params;
        
        const [rows] = await db.execute(
            'SELECT * FROM Package WHERE PackageNumber = ?',
            [packageNumber]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Package not found'
            });
        }
        
        res.json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        console.error('Error fetching package:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch package',
            error: error.message
        });
    }
});

// UPDATE - Update package information
router.put('/:packageNumber', async (req, res) => {
    try {
        const { packageNumber } = req.params;
        const { PackageName, PackageDescription, PackagePrice } = req.body;
        
        // Check if package exists
        const [existing] = await db.execute(
            'SELECT PackageNumber FROM Package WHERE PackageNumber = ?',
            [packageNumber]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Package not found'
            });
        }
        
        // Check if new name conflicts with other packages
        const [nameConflict] = await db.execute(
            'SELECT PackageNumber FROM Package WHERE PackageName = ? AND PackageNumber != ?',
            [PackageName, packageNumber]
        );
        
        if (nameConflict.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Package name already exists'
            });
        }
        
        // Update package
        await db.execute(
            'UPDATE Package SET PackageName = ?, PackageDescription = ?, PackagePrice = ? WHERE PackageNumber = ?',
            [PackageName, PackageDescription, PackagePrice, packageNumber]
        );
        
        res.json({
            success: true,
            message: 'Package updated successfully',
            data: {
                PackageNumber: parseInt(packageNumber),
                PackageName,
                PackageDescription,
                PackagePrice
            }
        });
    } catch (error) {
        console.error('Error updating package:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update package',
            error: error.message
        });
    }
});

// DELETE - Delete package
router.delete('/:packageNumber', async (req, res) => {
    try {
        const { packageNumber } = req.params;
        
        // Check if package exists
        const [existing] = await db.execute(
            'SELECT PackageNumber FROM Package WHERE PackageNumber = ?',
            [packageNumber]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Package not found'
            });
        }
        
        // Check if package is used in any service record
        const [services] = await db.execute(
            'SELECT COUNT(*) as count FROM ServicePackage WHERE PackageNumber = ?',
            [packageNumber]
        );
        
        if (services[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete package that has been used in services. Package has been used ' + services[0].count + ' times.'
            });
        }
        
        // Delete package
        await db.execute('DELETE FROM Package WHERE PackageNumber = ?', [packageNumber]);
        
        res.json({
            success: true,
            message: 'Package deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting package:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete package',
            error: error.message
        });
    }
});

// GET - Get package popularity/statistics
router.get('/stats/popularity', async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT p.PackageName, p.PackagePrice, 
                    COUNT(sp.RecordNumber) as usage_count,
                    SUM(p.PackagePrice) as total_revenue
             FROM Package p
             LEFT JOIN ServicePackage sp ON p.PackageNumber = sp.PackageNumber
             GROUP BY p.PackageNumber
             ORDER BY usage_count DESC`
        );
        
        res.json({
            success: true,
            data: rows
        });
    } catch (error) {
        console.error('Error fetching package stats:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch package statistics',
            error: error.message
        });
    }
});

module.exports = router;