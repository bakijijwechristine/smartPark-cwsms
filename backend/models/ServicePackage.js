const db = require('../config/db');
const Car = require('./Car');
const Package = require('./Package');

class ServicePackage {
    // Create new service record
    static async create(serviceData) {
        const { ServiceDate, PlateNumber, PackageNumber } = serviceData;
        
        // Validate required fields
        if (!ServiceDate || !PlateNumber || !PackageNumber) {
            throw new Error('Service date, plate number, and package number are required');
        }
        
        // Validate date
        const serviceDateObj = new Date(ServiceDate);
        if (isNaN(serviceDateObj.getTime())) {
            throw new Error('Invalid service date');
        }
        
        // Check if car exists
        const car = await Car.findByPlateNumber(PlateNumber);
        if (!car) {
            throw new Error('Car not found. Please add the car first.');
        }
        
        // Check if package exists
        const package_ = await Package.findByNumber(PackageNumber);
        if (!package_) {
            throw new Error('Package not found');
        }
        
        const [result] = await db.execute(
            `INSERT INTO ServicePackage (ServiceDate, PlateNumber, PackageNumber) 
             VALUES (?, ?, ?)`,
            [ServiceDate, PlateNumber, PackageNumber]
        );
        
        return {
            RecordNumber: result.insertId,
            ...serviceData
        };
    }
    
    // Get all service records with details
    static async findAll() {
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    c.PlateNumber, c.DriverName, c.PhoneNumber, c.CarType, c.CarSize,
                    p.PackageNumber, p.PackageName, p.PackageDescription, p.PackagePrice,
                    pay.PaymentNumber, pay.AmountPaid, pay.PaymentDate,
                    CASE 
                        WHEN pay.PaymentNumber IS NOT NULL THEN 'Paid'
                        ELSE 'Pending'
                    END as PaymentStatus
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             ORDER BY sp.ServiceDate DESC`
        );
        return rows;
    }
    
    // Find service record by record number
    static async findByRecordNumber(recordNumber) {
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    c.PlateNumber, c.DriverName, c.PhoneNumber, c.CarType, c.CarSize,
                    p.PackageNumber, p.PackageName, p.PackageDescription, p.PackagePrice,
                    pay.PaymentNumber, pay.AmountPaid, pay.PaymentDate
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             WHERE sp.RecordNumber = ?`,
            [recordNumber]
        );
        return rows[0];
    }
    
    // Update service record
    static async update(recordNumber, serviceData) {
        const { ServiceDate, PlateNumber, PackageNumber } = serviceData;
        
        // Check if record exists
        const existing = await this.findByRecordNumber(recordNumber);
        if (!existing) {
            throw new Error('Service record not found');
        }
        
        // Validate car if changed
        if (PlateNumber && PlateNumber !== existing.PlateNumber) {
            const car = await Car.findByPlateNumber(PlateNumber);
            if (!car) {
                throw new Error('Car not found');
            }
        }
        
        // Validate package if changed
        if (PackageNumber && PackageNumber !== existing.PackageNumber) {
            const package_ = await Package.findByNumber(PackageNumber);
            if (!package_) {
                throw new Error('Package not found');
            }
        }
        
        const [result] = await db.execute(
            `UPDATE ServicePackage 
             SET ServiceDate = ?, PlateNumber = ?, PackageNumber = ? 
             WHERE RecordNumber = ?`,
            [ServiceDate, PlateNumber, PackageNumber, recordNumber]
        );
        
        if (result.affectedRows === 0) {
            throw new Error('Service record not found');
        }
        
        return { RecordNumber: recordNumber, ...serviceData };
    }
    
    // Delete service record
    static async delete(recordNumber) {
        // Check if payment exists for this service
        const [payment] = await db.execute(
            'SELECT PaymentNumber FROM Payment WHERE RecordNumber = ?',
            [recordNumber]
        );
        
        if (payment.length > 0) {
            throw new Error('Cannot delete service record with existing payment. Delete payment first.');
        }
        
        const [result] = await db.execute(
            'DELETE FROM ServicePackage WHERE RecordNumber = ?',
            [recordNumber]
        );
        
        if (result.affectedRows === 0) {
            throw new Error('Service record not found');
        }
        
        return true;
    }
    
    // Get services by date range
    static async getByDateRange(startDate, endDate) {
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    c.PlateNumber, c.DriverName,
                    p.PackageName, p.PackagePrice
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             WHERE sp.ServiceDate BETWEEN ? AND ?
             ORDER BY sp.ServiceDate DESC`,
            [startDate, endDate]
        );
        return rows;
    }
    
    // Get services for a specific car
    static async getByCar(plateNumber) {
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    p.PackageName, p.PackagePrice,
                    pay.AmountPaid, pay.PaymentDate
             FROM ServicePackage sp
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             WHERE sp.PlateNumber = ?
             ORDER BY sp.ServiceDate DESC`,
            [plateNumber]
        );
        return rows;
    }
    
    // Get pending payments
    static async getPendingPayments() {
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    c.PlateNumber, c.DriverName, c.PhoneNumber,
                    p.PackageName, p.PackagePrice
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             LEFT JOIN Payment pay ON sp.RecordNumber = pay.RecordNumber
             WHERE pay.PaymentNumber IS NULL
             ORDER BY sp.ServiceDate ASC`
        );
        return rows;
    }
    
    // Get today's services
    static async getTodayServices() {
        const today = new Date().toISOString().split('T')[0];
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, 
                    c.PlateNumber, c.DriverName,
                    p.PackageName, p.PackagePrice
             FROM ServicePackage sp
             JOIN Car c ON sp.PlateNumber = c.PlateNumber
             JOIN Package p ON sp.PackageNumber = p.PackageNumber
             WHERE DATE(sp.ServiceDate) = ?
             ORDER BY sp.ServiceDate DESC`,
            [today]
        );
        return rows;
    }
    
    // Get service statistics
    static async getStatistics() {
        const [rows] = await db.execute(
            `SELECT 
                COUNT(*) as total_services,
                COUNT(DISTINCT PlateNumber) as unique_cars,
                AVG(p.PackagePrice) as average_price,
                SUM(p.PackagePrice) as total_revenue_before_payment
             FROM ServicePackage sp
             JOIN Package p ON sp.PackageNumber = p.PackageNumber`
        );
        return rows[0];
    }
}

module.exports = ServicePackage;