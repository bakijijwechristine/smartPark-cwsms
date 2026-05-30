import React, { useState, useEffect } from 'react';
import axios from 'axios';

function ServiceForm({ onServiceAdded, showToast }) {
  const [formData, setFormData] = useState({
    ServiceDate: new Date().toISOString().split('T')[0],
    PlateNumber: '',
    PackageNumber: ''
  });
  const [cars, setCars] = useState([]);
  const [packages, setPackages] = useState([]);

  useEffect(() => {
    fetchCars();
    fetchPackages();
  }, []);

  const fetchCars = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/cars');
      setCars(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch cars');
    }
  };

  const fetchPackages = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/packages');
      setPackages(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch packages');
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.post('http://localhost:5000/api/services', formData);
      if (response.data.success) {
        showToast('Service record created successfully!', 'success');
        
        // Reset form
        setFormData({
          ServiceDate: new Date().toISOString().split('T')[0],
          PlateNumber: '',
          PackageNumber: ''
        });
        
        // 🔥 Refresh the service list
        if (onServiceAdded) {
          onServiceAdded();
        }
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to create service record', 'error');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Create Service Record</h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Service Date</label>
          <input
            type="date"
            name="ServiceDate"
            value={formData.ServiceDate}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Select Car</label>
          <select
            name="PlateNumber"
            value={formData.PlateNumber}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="">Select Car</option>
            {cars.map((car) => (
              <option key={car.PlateNumber} value={car.PlateNumber}>
                {car.PlateNumber} - {car.DriverName}
              </option>
            ))}
          </select>
        </div>
        
        <div className="mb-6">
          <label className="block text-gray-700 mb-2">Select Package</label>
          <select
            name="PackageNumber"
            value={formData.PackageNumber}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="">Select Package</option>
            {packages.map((pkg) => (
              <option key={pkg.PackageNumber} value={pkg.PackageNumber}>
                {pkg.PackageName} - {parseInt(pkg.PackagePrice).toLocaleString()} RWF
              </option>
            ))}
          </select>
        </div>
        
        <button
          type="submit"
          className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors"
        >
          Create Service Record
        </button>
      </form>
    </div>
  );
}

export default ServiceForm;