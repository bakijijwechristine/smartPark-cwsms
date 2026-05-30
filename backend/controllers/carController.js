const db = require('../config/db');

// Create Car
exports.createCar = async (req, res) => {
    const { PlateNumber, CarType, CarSize, DriverName, PhoneNumber } = req.body;
    
    try {
        const [result] = await db.execute(
            'INSERT INTO Car (PlateNumber, CarType, CarSize, DriverName, PhoneNumber) VALUES (?, ?, ?, ?, ?)',
            [PlateNumber, CarType, CarSize, DriverName, PhoneNumber]
        );
        res.status(201).json({ success: true, message: 'Car added successfully', data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get all Cars
exports.getAllCars = async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM Car');
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Update Car
exports.updateCar = async (req, res) => {
    const { PlateNumber } = req.params;
    const { CarType, CarSize, DriverName, PhoneNumber } = req.body;
    
    try {
        await db.execute(
            'UPDATE Car SET CarType=?, CarSize=?, DriverName=?, PhoneNumber=? WHERE PlateNumber=?',
            [CarType, CarSize, DriverName, PhoneNumber, PlateNumber]
        );
        res.json({ success: true, message: 'Car updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Delete Car
exports.deleteCar = async (req, res) => {
    const { PlateNumber } = req.params;
    
    try {
        await db.execute('DELETE FROM Car WHERE PlateNumber=?', [PlateNumber]);
        res.json({ success: true, message: 'Car deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};