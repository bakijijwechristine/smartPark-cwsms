const db = require('../config/db');

// Create Payment
exports.createPayment = async (req, res) => {
    const { AmountPaid, PaymentDate, RecordNumber } = req.body;
    
    try {
        const [result] = await db.execute(
            'INSERT INTO Payment (AmountPaid, PaymentDate, RecordNumber) VALUES (?, ?, ?)',
            [AmountPaid, PaymentDate, RecordNumber]
        );
        res.status(201).json({ success: true, message: 'Payment recorded', data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get all Payments
exports.getAllPayments = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT p.PaymentNumber, p.AmountPaid, p.PaymentDate, 
                   sp.RecordNumber, c.PlateNumber, c.DriverName
            FROM Payment p
            JOIN ServicePackage sp ON p.RecordNumber = sp.RecordNumber
            JOIN Car c ON sp.PlateNumber = c.PlateNumber
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get Daily Report
exports.getDailyReport = async (req, res) => {
    const { date } = req.query;
    
    try {
        const [rows] = await db.execute(`
            SELECT c.PlateNumber, pkg.PackageName, pkg.PackageDescription, 
                   pay.AmountPaid, pay.PaymentDate
            FROM Payment pay
            JOIN ServicePackage sp ON pay.RecordNumber = sp.RecordNumber
            JOIN Car c ON sp.PlateNumber = c.PlateNumber
            JOIN Package pkg ON sp.PackageNumber = pkg.PackageNumber
            WHERE DATE(pay.PaymentDate) = ?
        `, [date]);
        
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Generate Bill
exports.generateBill = async (req, res) => {
    const { RecordNumber } = req.params;
    
    try {
        const [rows] = await db.execute(`
            SELECT c.PlateNumber, c.DriverName, c.PhoneNumber,
                   pkg.PackageName, pkg.PackagePrice, pkg.PackageDescription,
                   sp.ServiceDate, pay.AmountPaid, pay.PaymentDate
            FROM ServicePackage sp
            JOIN Car c ON sp.PlateNumber = c.PlateNumber
            JOIN Package pkg ON sp.PackageNumber = pkg.PackageNumber
            LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
            WHERE sp.RecordNumber = ?
        `, [RecordNumber]);
        
        if (rows.length > 0) {
            res.json({ success: true, data: rows[0] });
        } else {
            res.status(404).json({ success: false, message: 'Bill not found' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};