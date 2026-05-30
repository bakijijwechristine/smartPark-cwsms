const db = require('../config/db');
const ServicePackage = require('./ServicePackage');

class Payment {
    // Create new payment
    static async create(paymentData) {
        const { AmountPaid, PaymentDate, RecordNumber } = paymentData;
        
        // Validate required fields
        if (!AmountPaid || !PaymentDate || !RecordNumber) {
            throw new Error('Amount paid, payment date, and record number are required');
        }
        
        // Validate amount
        if (isNaN(AmountPaid) || AmountPaid <= 0) {
            throw new Error('Invalid payment amount');
        }
        
        // Check if service record exists
        const service = await ServicePackage.findByRecordNumber(RecordNumber);
        if (!service) {
            throw new Error('Service record not found');
        }
        
        // Check if payment already exists for this service
        const [existing] = await db.execute(
            'SELECT PaymentNumber FROM Payment WHERE RecordNumber = ?',
            [RecordNumber]
        );
        
        if (existing.length > 0) {
            throw new Error('Payment already recorded for this service');
        }
        
        // Validate payment amount matches package price
        if (parseFloat(AmountPaid) !== parseFloat(service.PackagePrice)) {
            throw new Error(`Payment amount should be ${service.PackagePrice} RWF`);
        }
        
        const [result] = await db.execute(
            `INSERT INTO Payment (AmountPaid, PaymentDate, RecordNumber) 
             VALUES (?, ?, ?)`,
            [AmountPaid, PaymentDate, RecordNumber]
        );
        
        return {
            PaymentNumber: result.insertId,
            ...paymentData
        };
    }
    
    // Get all payments with details
    static async findAll() {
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
        return rows;
    }
    
    // Find payment by payment number
    static async findByPaymentNumber(paymentNumber) {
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
        return rows[0];
    }
    
    // Find payment by service record
    static async findByServiceRecord(recordNumber) {
        const [rows] = await db.execute(
            `SELECT pay.PaymentNumber, pay.AmountPaid, pay.PaymentDate
             FROM Payment pay
             WHERE pay.RecordNumber = ?`,
            [recordNumber]
        );
        return rows[0];
    }
    
    // Update payment
    static async update(paymentNumber, paymentData) {
        const { AmountPaid, PaymentDate } = paymentData;
        
        // Check if payment exists
        const existing = await this.findByPaymentNumber(paymentNumber);
        if (!existing) {
            throw new Error('Payment not found');
        }
        
        // Validate amount
        if (AmountPaid && (isNaN(AmountPaid) || AmountPaid <= 0)) {
            throw new Error('Invalid payment amount');
        }
        
        const [result] = await db.execute(
            `UPDATE Payment 
             SET AmountPaid = ?, PaymentDate = ? 
             WHERE PaymentNumber = ?`,
            [AmountPaid, PaymentDate, paymentNumber]
        );
        
        if (result.affectedRows === 0) {
            throw new Error('Payment not found');
        }
        
        return { PaymentNumber: paymentNumber, ...paymentData };
    }
    
    // Delete payment
    static async delete(paymentNumber) {
        const [result] = await db.execute(
            'DELETE FROM Payment WHERE PaymentNumber = ?',
            [paymentNumber]
        );
        
        if (result.affectedRows === 0) {
            throw new Error('Payment not found');
        }
        
        return true;
    }
    
    // Get daily report
    static async getDailyReport(date) {
        const [rows] = await db.execute(
            `SELECT c.PlateNumber, p.PackageName, p.PackageDescription, 
                    pay.AmountPaid, pay.PaymentDate, pay.PaymentNumber,
                    sp.ServiceDate, c.DriverName
             FROM Payment pay
             JOIN ServicePackage sp ON pay.RecordNumber = sp.RecordNumber
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             WHERE DATE(pay.PaymentDate) = ?
             ORDER BY pay.PaymentDate DESC`,
            [date]
        );
        return rows;
    }
    
    // Get daily summary
    static async getDailySummary(date) {
        const [rows] = await db.execute(
            `SELECT 
                COUNT(*) as total_transactions,
                SUM(AmountPaid) as total_amount,
                AVG(AmountPaid) as average_amount,
                MIN(AmountPaid) as min_amount,
                MAX(AmountPaid) as max_amount
             FROM Payment
             WHERE DATE(PaymentDate) = ?`,
            [date]
        );
        return rows[0];
    }
    
    // Get monthly report
    static async getMonthlyReport(year, month) {
        const [rows] = await db.execute(
            `SELECT 
                DATE(pay.PaymentDate) as payment_date,
                COUNT(*) as transactions,
                SUM(pay.AmountPaid) as daily_total,
                GROUP_CONCAT(DISTINCT c.PlateNumber) as cars_served
             FROM Payment pay
             JOIN ServicePackage sp ON pay.RecordNumber = sp.RecordNumber
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             WHERE YEAR(pay.PaymentDate) = ? AND MONTH(pay.PaymentDate) = ?
             GROUP BY DATE(pay.PaymentDate)
             ORDER BY payment_date DESC`,
            [year, month]
        );
        return rows;
    }
    
    // Get payment statistics
    static async getStatistics() {
        const [rows] = await db.execute(
            `SELECT 
                COUNT(*) as total_payments,
                SUM(AmountPaid) as total_revenue,
                AVG(AmountPaid) as average_payment,
                DATE(MIN(PaymentDate)) as first_payment_date,
                DATE(MAX(PaymentDate)) as last_payment_date
             FROM Payment`
        );
        return rows[0];
    }
    
    // Generate bill/invoice for service
    static async generateBill(recordNumber) {
        const [rows] = await db.execute(
            `SELECT 
                sp.RecordNumber,
                sp.ServiceDate,
                c.PlateNumber,
                c.DriverName,
                c.PhoneNumber,
                p.PackageName,
                p.PackageDescription,
                p.PackagePrice,
                pay.AmountPaid,
                pay.PaymentDate,
                pay.PaymentNumber,
                DATE_FORMAT(pay.PaymentDate, '%Y-%m-%d %H:%i:%s') as formatted_payment_date
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             WHERE sp.RecordNumber = ?`,
            [recordNumber]
        );
        
        if (rows.length === 0) {
            throw new Error('Service record not found');
        }
        
        // Generate bill number
        const billNumber = `BILL-${recordNumber}-${Date.now()}`;
        
        return {
            billNumber,
            ...rows[0],
            generatedAt: new Date().toISOString()
        };
    }
    
    // Get revenue by period (daily, weekly, monthly)
    static async getRevenueByPeriod(periodType) {
        let groupBy;
        switch(periodType) {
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
        return rows;
    }
}

module.exports = Payment;