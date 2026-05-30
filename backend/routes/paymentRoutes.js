const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ============================================
// IMPORTANT: SPECIFIC ROUTES MUST COME BEFORE PARAMETER ROUTES
// ============================================

// 1. GET - Daily report (MUST come before /:paymentNumber)
router.get('/daily-report', async (req, res) => {
    try {
        const { date } = req.query;
        
        console.log('=== DAILY REPORT REQUEST ===');
        console.log('Date parameter:', date);
        
        let query = `
            SELECT 
                c.PlateNumber, 
                p.PackageName, 
                p.PackageDescription, 
                pay.AmountPaid, 
                pay.PaymentDate
            FROM Payment pay
            JOIN ServicePackage sp ON pay.RecordNumber = sp.RecordNumber
            JOIN Car c ON sp.PlateNumber = c.PlateNumber
            JOIN Package p ON sp.PackageNumber = p.PackageNumber
        `;
        
        let params = [];
        
        if (date && date !== 'undefined' && date !== 'null') {
            query += ` WHERE DATE(pay.PaymentDate) = ?`;
            params = [date];
            console.log('Filtering by date:', date);
        } else {
            console.log('No date filter, returning all payments');
        }
        
        query += ` ORDER BY pay.PaymentDate DESC`;
        
        const [rows] = await db.execute(query, params);
        
        console.log(`Found ${rows.length} records`);
        
        const summary = {
            total_transactions: rows.length,
            total_amount: rows.reduce((sum, row) => sum + parseFloat(row.AmountPaid), 0),
            date: date || 'all time'
        };
        
        res.json({
            success: true,
            data: rows,
            summary: summary,
            count: rows.length
        });
        
    } catch (error) {
        console.error('Error generating daily report:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate daily report',
            error: error.message
        });
    }
});

// 2. GET - Payment statistics (MUST come before /:paymentNumber)
router.get('/stats/summary', async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT 
                COUNT(*) as total_payments,
                SUM(AmountPaid) as total_revenue,
                AVG(AmountPaid) as average_payment,
                MIN(AmountPaid) as min_payment,
                MAX(AmountPaid) as max_payment,
                DATE(MIN(PaymentDate)) as first_payment,
                DATE(MAX(PaymentDate)) as last_payment
             FROM Payment`
        );
        
        res.json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        console.error('Error fetching payment stats:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payment statistics',
            error: error.message
        });
    }
});

// 3. GET - Revenue by period (MUST come before /:paymentNumber)
router.get('/revenue/:period', async (req, res) => {
    try {
        const { period } = req.params;
        let groupBy;
        
        switch(period) {
            case 'daily':
                groupBy = 'DATE(PaymentDate)';
                break;
            case 'weekly':
                groupBy = 'YEARWEEK(PaymentDate)';
                break;
            case 'monthly':
                groupBy = 'DATE_FORMAT(PaymentDate, "%Y-%m")';
                break;
            default:
                groupBy = 'DATE(PaymentDate)';
        }
        
        const [rows] = await db.execute(
            `SELECT 
                ${groupBy} as period,
                COUNT(*) as transactions,
                SUM(AmountPaid) as revenue
             FROM Payment
             GROUP BY period
             ORDER BY period DESC
             LIMIT 30`
        );
        
        res.json({
            success: true,
            data: rows,
            period_type: period
        });
    } catch (error) {
        console.error('Error fetching revenue data:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch revenue data',
            error: error.message
        });
    }
});

// 4. GET - Generate bill for service (MUST come before /:paymentNumber)
router.get('/bill/:recordNumber', async (req, res) => {
    try {
        const { recordNumber } = req.params;
        
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate,
                    c.PlateNumber, c.DriverName, c.PhoneNumber, c.CarType,
                    p.PackageName, p.PackageDescription, p.PackagePrice,
                    pay.AmountPaid, pay.PaymentDate
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             WHERE sp.RecordNumber = ?`,
            [recordNumber]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service record not found'
            });
        }
        
        const billNumber = `BILL-${recordNumber}-${Date.now()}`;
        
        res.json({
            success: true,
            data: {
                ...rows[0],
                billNumber,
                generatedAt: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('Error generating bill:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate bill',
            error: error.message
        });
    }
});

// 5. CREATE - Record new payment
router.post('/', async (req, res) => {
    try {
        const { AmountPaid, PaymentDate, RecordNumber } = req.body;
        
        if (!AmountPaid || !PaymentDate || !RecordNumber) {
            return res.status(400).json({
                success: false,
                message: 'Amount paid, payment date, and record number are required'
            });
        }
        
        if (isNaN(AmountPaid) || AmountPaid <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment amount'
            });
        }
        
        const [service] = await db.execute(
            `SELECT sp.RecordNumber, p.PackagePrice 
             FROM ServicePackage sp
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             WHERE sp.RecordNumber = ?`,
            [RecordNumber]
        );
        
        if (service.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service record not found'
            });
        }
        
        const [existingPayment] = await db.execute(
            'SELECT PaymentNumber FROM Payment WHERE RecordNumber = ?',
            [RecordNumber]
        );
        
        if (existingPayment.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Payment already recorded for this service'
            });
        }
        
        const expectedAmount = parseFloat(service[0].PackagePrice);
        const paidAmount = parseFloat(AmountPaid);
        
        if (paidAmount !== expectedAmount) {
            return res.status(400).json({
                success: false,
                message: `Payment amount should be ${expectedAmount} RWF. You entered ${paidAmount} RWF.`
            });
        }
        
        const [result] = await db.execute(
            'INSERT INTO Payment (AmountPaid, PaymentDate, RecordNumber) VALUES (?, ?, ?)',
            [AmountPaid, PaymentDate, RecordNumber]
        );
        
        res.status(201).json({
            success: true,
            message: 'Payment recorded successfully',
            data: {
                PaymentNumber: result.insertId,
                AmountPaid,
                PaymentDate,
                RecordNumber
            }
        });
    } catch (error) {
        console.error('Error creating payment:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// 6. READ - Get all payments
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT pay.PaymentNumber, pay.AmountPaid, pay.PaymentDate,
                    sp.RecordNumber, sp.ServiceDate,
                    c.PlateNumber, c.DriverName, c.PhoneNumber,
                    p.PackageName, p.PackageDescription, p.PackagePrice
             FROM Payment pay
             JOIN ServicePackage sp ON pay.RecordNumber = sp.RecordNumber
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             ORDER BY pay.PaymentDate DESC`
        );
        
        res.json({
            success: true,
            data: rows,
            count: rows.length
        });
    } catch (error) {
        console.error('Error fetching payments:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payments',
            error: error.message
        });
    }
});

// 7. READ - Get single payment by ID (MUST COME LAST)
router.get('/:paymentNumber', async (req, res) => {
    try {
        const { paymentNumber } = req.params;
        
        // Skip if paymentNumber is not a number
        if (isNaN(paymentNumber)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment number'
            });
        }
        
        const [rows] = await db.execute(
            `SELECT pay.PaymentNumber, pay.AmountPaid, pay.PaymentDate,
                    sp.RecordNumber, sp.ServiceDate,
                    c.PlateNumber, c.DriverName, c.PhoneNumber,
                    p.PackageName, p.PackageDescription, p.PackagePrice
             FROM Payment pay
             JOIN ServicePackage sp ON pay.RecordNumber = sp.RecordNumber
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             WHERE pay.PaymentNumber = ?`,
            [paymentNumber]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }
        
        res.json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        console.error('Error fetching payment:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payment',
            error: error.message
        });
    }
});

// 8. UPDATE - Update payment
router.put('/:paymentNumber', async (req, res) => {
    try {
        const { paymentNumber } = req.params;
        const { AmountPaid, PaymentDate } = req.body;
        
        const [existing] = await db.execute(
            'SELECT * FROM Payment WHERE PaymentNumber = ?',
            [paymentNumber]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }
        
        const [service] = await db.execute(
            `SELECT p.PackagePrice 
             FROM Payment pay
             JOIN ServicePackage sp ON pay.RecordNumber = sp.RecordNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             WHERE pay.PaymentNumber = ?`,
            [paymentNumber]
        );
        
        if (AmountPaid && parseFloat(AmountPaid) !== parseFloat(service[0].PackagePrice)) {
            return res.status(400).json({
                success: false,
                message: `Payment amount must be ${service[0].PackagePrice} RWF`
            });
        }
        
        await db.execute(
            'UPDATE Payment SET AmountPaid = ?, PaymentDate = ? WHERE PaymentNumber = ?',
            [AmountPaid, PaymentDate, paymentNumber]
        );
        
        res.json({
            success: true,
            message: 'Payment updated successfully'
        });
    } catch (error) {
        console.error('Error updating payment:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update payment',
            error: error.message
        });
    }
});

// 9. DELETE - Delete payment
router.delete('/:paymentNumber', async (req, res) => {
    try {
        const { paymentNumber } = req.params;
        
        const [existing] = await db.execute(
            'SELECT PaymentNumber FROM Payment WHERE PaymentNumber = ?',
            [paymentNumber]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }
        
        await db.execute('DELETE FROM Payment WHERE PaymentNumber = ?', [paymentNumber]);
        
        res.json({
            success: true,
            message: 'Payment deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting payment:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete payment',
            error: error.message
        });
    }
});

module.exports = router;