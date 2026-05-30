const db = require('../config/db');

class Car {
    // Create new car
    static async create(carData) {
        const { PlateNumber, CarType, CarSize, DriverName, PhoneNumber } = carData;
        
        // Validate required fields
        if (!PlateNumber || !CarType || !CarSize || !DriverName || !PhoneNumber) {
            throw new Error('All fields are required');
        }
        
        // Validate phone number format (Rwandan format)
        const phoneRegex = /^((07[2389]\d{7})|(05\d{8})|(\+2507[2389]\d{7}))$/;
        if (!phoneRegex.test(PhoneNumber)) {
            throw new Error('Invalid phone number format');
        }
        
        // Check if car already exists
        const [existing] = await db.execute(
            'SELECT PlateNumber FROM Car WHERE PlateNumber = ?',
            [PlateNumber]
        );
        
        if (existing.length > 0) {
            throw new Error('Car with this plate number already exists');
        }
        
        const [result] = await db.execute(
            `INSERT INTO Car (PlateNumber, CarType, CarSize, DriverName, PhoneNumber) 
             VALUES (?, ?, ?, ?, ?)`,
            [PlateNumber, CarType, CarSize, DriverName, PhoneNumber]
        );
        
        return { PlateNumber, ...carData };
    }
    
    // Get all cars
    static async findAll() {
        const [rows] = await db.execute(
            'SELECT * FROM Car ORDER BY DriverName'
        );
        return rows;
    }
    
    // Find car by plate number
    static async findByPlateNumber(plateNumber) {
        const [rows] = await db.execute(
            'SELECT * FROM Car WHERE PlateNumber = ?',
            [plateNumber]
        );
        return rows[0];
    }
    
    // Update car information
    static async update(plateNumber, carData) {
        const { CarType, CarSize, DriverName, PhoneNumber } = carData;
        
        const [result] = await db.execute(
            `UPDATE Car 
             SET CarType = ?, CarSize = ?, DriverName = ?, PhoneNumber = ? 
             WHERE PlateNumber = ?`,
            [CarType, CarSize, DriverName, PhoneNumber, plateNumber]
        );
        
        if (result.affectedRows === 0) {
            throw new Error('Car not found');
        }
        
        return { PlateNumber: plateNumber, ...carData };
    }
    
    // Delete car
    static async delete(plateNumber) {
        // Check if car has service records
        const [services] = await db.execute(
            'SELECT COUNT(*) as count FROM ServicePackage WHERE PlateNumber = ?',
            [plateNumber]
        );
        
        if (services[0].count > 0) {
            throw new Error('Cannot delete car with existing service records');
        }
        
        const [result] = await db.execute(
            'DELETE FROM Car WHERE PlateNumber = ?',
            [plateNumber]
        );
        
        if (result.affectedRows === 0) {
            throw new Error('Car not found');
        }
        
        return true;
    }
    
    // Search cars by driver name or plate number
    static async search(searchTerm) {
        const [rows] = await db.execute(
            `SELECT * FROM Car 
             WHERE DriverName LIKE ? OR PlateNumber LIKE ?
             ORDER BY DriverName`,
            [`%${searchTerm}%`, `%${searchTerm}%`]
        );
        return rows;
    }
    
    // Get car service history
    static async getServiceHistory(plateNumber) {
        const [rows] = await db.execute(
            `SELECT sp.RecordNumber, sp.ServiceDate, p.PackageName, p.PackagePrice,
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
}

module.exports = Car;