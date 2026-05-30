import React, { useState } from 'react';
import axios from 'axios';

function CarForm({ onCarAdded, showToast }) {
  const [formData, setFormData] = useState({
    PlateNumber: '',
    CarType: '',
    CarSize: '',
    DriverName: '',
    PhoneNumber: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.post('http://localhost:5000/api/cars', formData);
      if (response.data.success) {
        showToast('Car added successfully!', 'success');
        
        setFormData({
          PlateNumber: '',
          CarType: '',
          CarSize: '',
          DriverName: '',
          PhoneNumber: ''
        });
        
        if (onCarAdded) {
          onCarAdded();
        }
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to add car', 'error');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Add New Car</h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Plate Number</label>
          <input
            type="text"
            name="PlateNumber"
            value={formData.PlateNumber}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
            placeholder="e.g., RAB001C"
          />
        </div>
        
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Car Type</label>
          <input
            type="text"
            name="CarType"
            value={formData.CarType}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
            placeholder="e.g., Toyota, Mercedes"
          />
        </div>
        
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Car Size</label>
          <select
            name="CarSize"
            value={formData.CarSize}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="">Select Size</option>
            <option value="Small">Small</option>
            <option value="Medium">Medium</option>
            <option value="Large">Large</option>
            <option value="SUV">SUV</option>
          </select>
        </div>
        
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Driver Name</label>
          <input
            type="text"
            name="DriverName"
            value={formData.DriverName}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        
        <div className="mb-6">
          <label className="block text-gray-700 mb-2">Phone Number</label>
          <input
            type="tel"
            name="PhoneNumber"
            value={formData.PhoneNumber}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
            placeholder="e.g., 0788123456"
          />
        </div>
        
        <button
          type="submit"
          className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors"
        >
          Add Car
        </button>
      </form>
    </div>
  );
}

export default CarForm;