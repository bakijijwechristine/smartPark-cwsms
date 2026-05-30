import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function ServiceList({ refreshTrigger, showToast }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [editData, setEditData] = useState({});
  const [cars, setCars] = useState([]);
  const [packages, setPackages] = useState([]);
  const navigate = useNavigate();

  // Fetch cars and packages for dropdowns
  useEffect(() => {
    fetchCars();
    fetchPackages();
  }, []);

  const fetchCars = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/cars');
      if (response.data.success) {
        setCars(response.data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch cars:', error);
    }
  };

  const fetchPackages = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/packages');
      if (response.data.success) {
        setPackages(response.data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch packages:', error);
    }
  };

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:5000/api/services');
      console.log('Fetched services:', response.data);
      
      if (response.data.success && Array.isArray(response.data.data)) {
        setServices(response.data.data);
      } else {
        setServices([]);
      }
    } catch (error) {
      console.error('Failed to fetch services:', error);
      if (showToast) {
        showToast('Failed to fetch service records', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices, refreshTrigger]);

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this service record?')) {
      try {
        await axios.delete(`http://localhost:5000/api/services/${id}`);
        showToast('Service record deleted successfully', 'success');
        fetchServices();
      } catch (error) {
        console.error('Delete error:', error);
        showToast(error.response?.data?.message || 'Failed to delete service record', 'error');
      }
    }
  };

  const handleEdit = (service) => {
    setEditing(service.RecordNumber);
    setEditData({
      RecordNumber: service.RecordNumber,
      ServiceDate: service.ServiceDate?.split('T')[0] || '',
      PlateNumber: service.PlateNumber,
      PackageNumber: service.PackageNumber || '',
      PackageName: service.PackageName
    });
  };

  const handleUpdate = async () => {
    // Validate required fields
    if (!editData.ServiceDate) {
      showToast('Please select a service date', 'error');
      return;
    }
    if (!editData.PlateNumber) {
      showToast('Please select a car', 'error');
      return;
    }
    if (!editData.PackageNumber) {
      showToast('Please select a package', 'error');
      return;
    }
    
    try {
      // Prepare data for update
      const updatePayload = {
        ServiceDate: editData.ServiceDate,
        PlateNumber: editData.PlateNumber,
        PackageNumber: parseInt(editData.PackageNumber)
      };
      
      console.log('Updating service with payload:', updatePayload);
      
      const response = await axios.put(`http://localhost:5000/api/services/${editing}`, updatePayload);
      
      console.log('Update response:', response.data);
      
      if (response.data.success) {
        showToast('Service record updated successfully!', 'success');
        setEditing(null);
        setEditData({});
        fetchServices();
      } else {
        showToast(response.data.message || 'Failed to update service record', 'error');
      }
    } catch (error) {
      console.error('Update error:', error);
      
      if (error.response) {
        console.error('Error response data:', error.response.data);
        showToast(error.response.data?.message || 'Failed to update service record', 'error');
      } else if (error.request) {
        showToast('Cannot connect to server. Please check if backend is running.', 'error');
      } else {
        showToast('Error: ' + error.message, 'error');
      }
    }
  };

  const generateBill = (recordNumber) => {
    navigate(`/bill/${recordNumber}`);
  };

  if (loading && services.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Service Records</h2>
        <div className="text-center py-8 text-gray-500">Loading service records...</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Service Records</h2>
        <button
          onClick={fetchServices}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
        >
          🔄 Refresh
        </button>
      </div>
      
      {services.length === 0 ? (
        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
          🛠️ No service records found
          <div className="text-sm mt-2">Create your first service record using the form on the left</div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-200">
            <thead>
              <tr className="bg-gray-200 text-gray-700">
                <th className="py-3 px-4 text-left">Record #</th>
                <th className="py-3 px-4 text-left">Date</th>
                <th className="py-3 px-4 text-left">Plate #</th>
                <th className="py-3 px-4 text-left">Driver</th>
                <th className="py-3 px-4 text-left">Package</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.RecordNumber} className="border-b hover:bg-gray-50">
                  {editing === service.RecordNumber ? (
                    <>
                      <td className="py-3 px-4">{service.RecordNumber}</td>
                      <td className="py-3 px-4">
                        <input
                          type="date"
                          value={editData.ServiceDate || ''}
                          onChange={(e) => setEditData({...editData, ServiceDate: e.target.value})}
                          className="border rounded px-2 py-1 w-full"
                        />
                       </td>
                      <td className="py-3 px-4">
                        <select
                          value={editData.PlateNumber || ''}
                          onChange={(e) => setEditData({...editData, PlateNumber: e.target.value})}
                          className="border rounded px-2 py-1 w-full"
                        >
                          <option value="">Select Car</option>
                          {cars.map((car) => (
                            <option key={car.PlateNumber} value={car.PlateNumber}>
                              {car.PlateNumber} - {car.DriverName}
                            </option>
                          ))}
                        </select>
                       </td>
                      <td className="py-3 px-4">
                        {cars.find(c => c.PlateNumber === editData.PlateNumber)?.DriverName || service.DriverName}
                       </td>
                      <td className="py-3 px-4">
                        <select
                          value={editData.PackageNumber || ''}
                          onChange={(e) => setEditData({...editData, PackageNumber: e.target.value})}
                          className="border rounded px-2 py-1 w-full"
                        >
                          <option value="">Select Package</option>
                          {packages.map((pkg) => (
                            <option key={pkg.PackageNumber} value={pkg.PackageNumber}>
                              {pkg.PackageName} - {parseInt(pkg.PackagePrice).toLocaleString()} RWF
                            </option>
                          ))}
                        </select>
                       </td>
                      <td className="py-3 px-4 text-right">
                        {packages.find(p => p.PackageNumber == editData.PackageNumber)?.PackagePrice || service.PackagePrice} RWF
                       </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={handleUpdate}
                          className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 mr-2"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditing(null)}
                          className="bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600"
                        >
                          Cancel
                        </button>
                       </td>
                    </>
                  ) : (
                    <>
                      <td className="py-3 px-4">{service.RecordNumber}</td>
                      <td className="py-3 px-4">{new Date(service.ServiceDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4">{service.PlateNumber}</td>
                      <td className="py-3 px-4">{service.DriverName}</td>
                      <td className="py-3 px-4">{service.PackageName}</td>
                      <td className="py-3 px-4 text-right">{parseInt(service.PackagePrice).toLocaleString()} RWF</td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleEdit(service)}
                          className="text-blue-600 hover:text-blue-800 mr-3"
                          title="Edit"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDelete(service.RecordNumber)}
                          className="text-red-600 hover:text-red-800 mr-3"
                          title="Delete"
                        >
                          🗑️ Delete
                        </button>
                        <button
                          onClick={() => generateBill(service.RecordNumber)}
                          className="text-green-600 hover:text-green-800"
                          title="Generate Bill"
                        >
                          📄 Bill
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 text-sm text-gray-600 bg-gray-50 p-2 rounded">
            📊 Total service records: <strong>{services.length}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

export default ServiceList;