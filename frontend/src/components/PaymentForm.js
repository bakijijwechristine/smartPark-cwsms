import React, { useState, useEffect } from 'react';
import axios from 'axios';

function PaymentForm({ onPaymentAdded, showToast }) {
  const [formData, setFormData] = useState({
    AmountPaid: '',
    PaymentDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
    RecordNumber: ''
  });
  const [pendingServices, setPendingServices] = useState([]);
  const [selectedService, setSelectedService] = useState(null);

  useEffect(() => {
    fetchPendingServices();
  }, []);

  const fetchPendingServices = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/services/pending');
      setPendingServices(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch pending services');
    }
  };

  const handleServiceSelect = (e) => {
    const recordNumber = e.target.value;
    setFormData({ ...formData, RecordNumber: recordNumber });
    
    const service = pendingServices.find(s => s.RecordNumber == recordNumber);
    setSelectedService(service);
    if (service) {
      setFormData({
        ...formData,
        RecordNumber: recordNumber,
        AmountPaid: service.PackagePrice
      });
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
      const response = await axios.post('http://localhost:5000/api/payments', formData);
      if (response.data.success) {
        showToast('Payment recorded successfully!', 'success');
        
        // Reset form
        setFormData({
          AmountPaid: '',
          PaymentDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
          RecordNumber: ''
        });
        setSelectedService(null);
        fetchPendingServices(); // Refresh pending services list
        
        // 🔥 Refresh the payment list
        if (onPaymentAdded) {
          onPaymentAdded();
        }
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to record payment', 'error');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Record Payment</h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Select Service Record</label>
          <select
            value={formData.RecordNumber}
            onChange={handleServiceSelect}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="">Select Service</option>
            {pendingServices.map((service) => (
              <option key={service.RecordNumber} value={service.RecordNumber}>
                #{service.RecordNumber} - {service.PlateNumber} - {service.DriverName} - {service.PackageName}
              </option>
            ))}
          </select>
        </div>
        
        {selectedService && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Package:</strong> {selectedService.PackageName}<br/>
              <strong>Amount Due:</strong> {parseInt(selectedService.PackagePrice).toLocaleString()} RWF
            </p>
          </div>
        )}
        
        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Amount Paid (RWF)</label>
          <input
            type="number"
            name="AmountPaid"
            value={formData.AmountPaid}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        
        <div className="mb-6">
          <label className="block text-gray-700 mb-2">Payment Date & Time</label>
          <input
            type="datetime-local"
            name="PaymentDate"
            value={formData.PaymentDate}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        
        <button
          type="submit"
          className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors"
        >
          Record Payment
        </button>
      </form>
    </div>
  );
}

export default PaymentForm;