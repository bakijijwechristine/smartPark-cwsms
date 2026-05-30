const express = require('express');
const router = express.Router();
const db = require('../config/db');
const Car = require('../models/Car');

// Middleware to verify token (optional, for production)
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return next(); // Continue without token for now (development)
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        next();
    }
};

// CREATE - Add new car (Insert operation)
router.post('/', verifyToken, async (req, res) => {
    try {
        const { PlateNumber, CarType, CarSize, DriverName, PhoneNumber } = req.body;
        
        // Validate required fields
        if (!PlateNumber || !CarType || !CarSize || !DriverName || !PhoneNumber) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required: PlateNumber, CarType, CarSize, DriverName, PhoneNumber'
            });
        }
        
        // Check if car already exists
        const [existing] = await db.execute(
            'SELECT PlateNumber FROM Car WHERE PlateNumber = ?',
            [PlateNumber]
        );
        
        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Car with this plate number already exists'
            });
        }
        
        // Insert new car
        const [result] = await db.execute(
            'INSERT INTO Car (PlateNumber, CarType, CarSize, DriverName, PhoneNumber) VALUES (?, ?, ?, ?, ?)',
            [PlateNumber, CarType, CarSize, DriverName, PhoneNumber]
        );
        
        res.status(201).json({
            success: true,
            message: 'Car added successfully',
            data: {
                PlateNumber,
                CarType,
                CarSize,
                DriverName,
                PhoneNumber
            }
        });
    } catch (error) {
        console.error('Error creating car:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// READ - Get all cars (Retrieve operation)
router.get('/', verifyToken, async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM Car ORDER BY DriverName'
        );
        
        res.json({
            success: true,
            data: rows,
            count: rows.length
        });
    } catch (error) {
        console.error('Error fetching cars:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch cars',
            error: error.message
        });
    }
});

// READ - Get single car by plate number
router.get('/:plateNumber', verifyToken, async (req, res) => {
    try {
        const { plateNumber } = req.params;
        
        const [rows] = await db.execute(
            'SELECT * FROM Car WHERE PlateNumber = ?',
            [plateNumber]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Car not found'
            });
        }
        
        res.json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        console.error('Error fetching car:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch car',
            error: error.message
        });
    }
});

// UPDATE - Update car information
router.put('/:plateNumber', verifyToken, async (req, res) => {
    try {
        const { plateNumber } = req.params;
        const { CarType, CarSize, DriverName, PhoneNumber } = req.body;
        
        // Check if car exists
        const [existing] = await db.execute(
            'SELECT PlateNumber FROM Car WHERE PlateNumber = ?',
            [plateNumber]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Car not found'
            });
        }
        
        // Update car
        const [result] = await db.execute(
            'UPDATE Car SET CarType = ?, CarSize = ?, DriverName = ?, PhoneNumber = ? WHERE PlateNumber = ?',
            [CarType, CarSize, DriverName, PhoneNumber, plateNumber]
        );
        
        res.json({
            success: true,
            message: 'Car updated successfully',
            data: {
                PlateNumber: plateNumber,
                CarType,
                CarSize,
                DriverName,
                PhoneNumber
            }
        });
    } catch (error) {
        console.error('Error updating car:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update car',
            error: error.message
        });
    }
});

// DELETE - Delete car
router.delete('/:plateNumber', verifyToken, async (req, res) => {
    try {
        const { plateNumber } = req.params;
        
        // Check if car exists
        const [existing] = await db.execute(
            'SELECT PlateNumber FROM Car WHERE PlateNumber = ?',
            [plateNumber]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Car not found'
            });
        }
        
        // Check if car has service records
        const [services] = await db.execute(
            'SELECT COUNT(*) as count FROM ServicePackage WHERE PlateNumber = ?',
            [plateNumber]
        );
        
        if (services[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete car with existing service records. Delete service records first.'
            });
        }
        
        // Delete car
        await db.execute('DELETE FROM Car WHERE PlateNumber = ?', [plateNumber]);
        
        res.json({
            success: true,
            message: 'Car deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting car:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete car',
            error: error.message
        });
    }
});

// GET - Search cars by driver name or plate number
router.get('/search/:term', verifyToken, async (req, res) => {
    try {
        const { term } = req.params;
        
        const [rows] = await db.execute(
            'SELECT * FROM Car WHERE DriverName LIKE ? OR PlateNumber LIKE ?',
            [`%${term}%`, `%${term}%`]
        );
        
        res.json({
            success: true,
            data: rows,
            count: rows.length
        });
    } catch (error) {
        console.error('Error searching cars:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to search cars',
            error: error.message
        });
    }
});

// GET - Get car service history
router.get('/:plateNumber/history', verifyToken, async (req, res) => {
    try {
        const { plateNumber } = req.params;
        
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    p.PackageName, p.PackagePrice, p.PackageDescription,
                    pay.AmountPaid, pay.PaymentDate,
                    CASE WHEN pay.PaymentNumber IS NOT NULL THEN 'Paid' ELSE 'Pending' END as PaymentStatus
             FROM ServicePackage sp
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             WHERE sp.PlateNumber = ?
             ORDER BY sp.ServiceDate DESC`,
            [plateNumber]
        );
        
        res.json({
            success: true,
            data: rows,
            count: rows.length
        });
    } catch (error) {
        console.error('Error fetching car history:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch car history',
            error: error.message
        });
    }
});

module.exports = router;