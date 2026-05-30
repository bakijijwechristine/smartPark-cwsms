import React, { useState } from 'react';
import axios from 'axios';

function PackageForm({ onPackageAdded, showToast }) {
  const [formData, setFormData] = useState({
    PackageName: '',
    PackageDescription: '',
    PackagePrice: ''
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
      const response = await axios.post('http://localhost:5000/api/packages', formData);
      if (response.data.success) {
        showToast('Package added successfully!', 'success');
        
        // Clear the form
        setFormData({
          PackageName: '',
          PackageDescription: '',
          PackagePrice: ''
        });
        
        // 🔥 Refresh the package list
        if (onPackageAdded) {
          onPackageAdded();
        }
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to add package', 'error');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Add New Package</h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Package Name</label>
          <input
            type="text"
            name="PackageName"
            value={formData.PackageName}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
            placeholder="e.g., Basic wash"
          />
        </div>
        
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Package Description</label>
          <textarea
            name="PackageDescription"
            value={formData.PackageDescription}
            onChange={handleChange}
            rows="3"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Describe the package..."
          />
        </div>
        
        <div className="mb-6">
          <label className="block text-gray-700 mb-2">Package Price (RWF)</label>
          <input
            type="number"
            name="PackagePrice"
            value={formData.PackagePrice}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
            placeholder="e.g., 5000"
          />
        </div>
        
        <button
          type="submit"
          className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors"
        >
          Add Package
        </button>
      </form>
    </div>
  );
}

export default PackageForm;