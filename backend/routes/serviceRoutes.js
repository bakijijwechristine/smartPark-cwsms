const express = require('express');
const router = express.Router();
const db = require('../config/db');

// CREATE - Create new service record
router.post('/', async (req, res) => {
    try {
        const { ServiceDate, PlateNumber, PackageNumber } = req.body;
        
        if (!ServiceDate || !PlateNumber || !PackageNumber) {
            return res.status(400).json({
                success: false,
                message: 'Service date, plate number, and package number are required'
            });
        }
        
        const [car] = await db.execute(
            'SELECT PlateNumber FROM Car WHERE PlateNumber = ?',
            [PlateNumber]
        );
        
        if (car.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Car not found. Please add the car first.'
            });
        }
        
        const [package_] = await db.execute(
            'SELECT PackageNumber FROM Package WHERE PackageNumber = ?',
            [PackageNumber]
        );
        
        if (package_.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Package not found'
            });
        }
        
        const [result] = await db.execute(
            'INSERT INTO ServicePackage (ServiceDate, PlateNumber, PackageNumber) VALUES (?, ?, ?)',
            [ServiceDate, PlateNumber, PackageNumber]
        );
        
        res.status(201).json({
            success: true,
            message: 'Service record created successfully',
            data: {
                RecordNumber: result.insertId,
                ServiceDate,
                PlateNumber,
                PackageNumber
            }
        });
    } catch (error) {
        console.error('Error creating service record:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// READ - Get all service records
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    c.PlateNumber, c.DriverName, c.PhoneNumber, c.CarType, c.CarSize,
                    p.PackageNumber, p.PackageName, p.PackageDescription, p.PackagePrice,
                    pay.PaymentNumber, pay.AmountPaid, pay.PaymentDate
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             ORDER BY sp.ServiceDate DESC`
        );
        
        res.json({
            success: true,
            data: rows,
            count: rows.length
        });
    } catch (error) {
        console.error('Error fetching service records:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch service records',
            error: error.message
        });
    }
});

// READ - Get pending services
router.get('/pending', async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    c.PlateNumber, c.DriverName,
                    p.PackageName, p.PackagePrice
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             WHERE pay.PaymentNumber IS NULL
             ORDER BY sp.ServiceDate ASC`
        );
        
        res.json({
            success: true,
            data: rows,
            count: rows.length
        });
    } catch (error) {
        console.error('Error fetching pending services:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch pending services',
            error: error.message
        });
    }
});

// READ - Get single service record
router.get('/:recordNumber', async (req, res) => {
    try {
        const { recordNumber } = req.params;
        
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    c.PlateNumber, c.DriverName, c.PhoneNumber,
                    p.PackageName, p.PackagePrice
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             WHERE sp.RecordNumber = ?`,
            [recordNumber]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service record not found'
            });
        }
        
        res.json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        console.error('Error fetching service record:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch service record',
            error: error.message
        });
    }
});

// ============================================
// FIXED: UPDATE - Update service record
// ============================================
router.put('/:recordNumber', async (req, res) => {
    try {
        const { recordNumber } = req.params;
        const { ServiceDate, PlateNumber, PackageNumber } = req.body;
        
        console.log('=== UPDATE SERVICE RECORD ===');
        console.log('Record Number:', recordNumber);
        console.log('Update Data:', { ServiceDate, PlateNumber, PackageNumber });
        
        // Validate required fields
        if (!ServiceDate || !PlateNumber || !PackageNumber) {
            return res.status(400).json({
                success: false,
                message: 'Service date, plate number, and package number are required'
            });
        }
        
        // Check if service record exists
        const [existing] = await db.execute(
            'SELECT * FROM ServicePackage WHERE RecordNumber = ?',
            [recordNumber]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service record not found'
            });
        }
        
        // Check if payment exists for this service
        const [payment] = await db.execute(
            'SELECT PaymentNumber FROM Payment WHERE RecordNumber = ?',
            [recordNumber]
        );
        
        if (payment.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot update service record after payment has been made. Please delete the payment first.'
            });
        }
        
        // Validate car exists
        const [car] = await db.execute(
            'SELECT PlateNumber FROM Car WHERE PlateNumber = ?',
            [PlateNumber]
        );
        
        if (car.length === 0) {
            return res.status(404).json({
                success: false,
                message: `Car with plate number "${PlateNumber}" not found`
            });
        }
        
        // Validate package exists
        const [package_] = await db.execute(
            'SELECT PackageNumber FROM Package WHERE PackageNumber = ?',
            [PackageNumber]
        );
        
        if (package_.length === 0) {
            return res.status(404).json({
                success: false,
                message: `Package with ID "${PackageNumber}" not found`
            });
        }
        
        // Perform the update
        const [result] = await db.execute(
            `UPDATE ServicePackage 
             SET ServiceDate = ?, PlateNumber = ?, PackageNumber = ? 
             WHERE RecordNumber = ?`,
            [ServiceDate, PlateNumber, PackageNumber, recordNumber]
        );
        
        console.log('Update result:', result);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service record not found or no changes made'
            });
        }
        
        res.json({
            success: true,
            message: 'Service record updated successfully',
            data: {
                RecordNumber: parseInt(recordNumber),
                ServiceDate,
                PlateNumber,
                PackageNumber
            }
        });
        
    } catch (error) {
        console.error('Error updating service record:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update service record',
            error: error.message
        });
    }
});

// DELETE - Delete service record
router.delete('/:recordNumber', async (req, res) => {
    try {
        const { recordNumber } = req.params;
        
        const [existing] = await db.execute(
            'SELECT RecordNumber FROM ServicePackage WHERE RecordNumber = ?',
            [recordNumber]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service record not found'
            });
        }
        
        const [payment] = await db.execute(
            'SELECT PaymentNumber FROM Payment WHERE RecordNumber = ?',
            [recordNumber]
        );
        
        if (payment.length > 0) {
            await db.execute('DELETE FROM Payment WHERE RecordNumber = ?', [recordNumber]);
        }
        
        await db.execute('DELETE FROM ServicePackage WHERE RecordNumber = ?', [recordNumber]);
        
        res.json({
            success: true,
            message: 'Service record deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting service record:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete service record',
            error: error.message
        });
    }
});

module.exports = router;