const db = require('../config/db');

// Create ServiceRecord
exports.createService = async (req, res) => {
    const { ServiceDate, PlateNumber, PackageNumber } = req.body;
    
    try {
        const [result] = await db.execute(
            'INSERT INTO ServicePackage (ServiceDate, PlateNumber, PackageNumber) VALUES (?, ?, ?)',
            [ServiceDate, PlateNumber, PackageNumber]
        );
        res.status(201).json({ success: true, message: 'Service record created', data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get all Service Records
exports.getAllServices = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT sp.RecordNumber, sp.ServiceDate, c.PlateNumber, c.DriverName, 
                   p.PackageName, p.PackagePrice
            FROM ServicePackage sp
            JOIN Car c ON sp.PlateNumber = c.PlateNumber
            JOIN Package p ON sp.PackageNumber = p.PackageNumber
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Update Service Record
exports.updateService = async (req, res) => {
    const { RecordNumber } = req.params;
    const { ServiceDate, PlateNumber, PackageNumber } = req.body;
    
    try {
        await db.execute(
            'UPDATE ServicePackage SET ServiceDate=?, PlateNumber=?, PackageNumber=? WHERE RecordNumber=?',
            [ServiceDate, PlateNumber, PackageNumber, RecordNumber]
        );
        res.json({ success: true, message: 'Service record updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Delete Service Record
exports.deleteService = async (req, res) => {
    const { RecordNumber } = req.params;
    
    try {
        await db.execute('DELETE FROM ServicePackage WHERE RecordNumber=?', [RecordNumber]);
        res.json({ success: true, message: 'Service record deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};