import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

function PaymentList({ refreshTrigger, showToast }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:5000/api/payments');
      console.log('Fetched payments:', response.data);
      
      if (response.data.success && Array.isArray(response.data.data)) {
        setPayments(response.data.data);
      } else {
        setPayments([]);
      }
    } catch (error) {
      console.error('Failed to fetch payments:', error);
      if (showToast) {
        showToast('Failed to fetch payments', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments, refreshTrigger]);

  if (loading && payments.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Payment History</h2>
        <div className="text-center py-8 text-gray-500">Loading payments...</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Payment History</h2>
        <button
          onClick={fetchPayments}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
        >
          🔄 Refresh
        </button>
      </div>
      
      {payments.length === 0 ? (
        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
          💰 No payment records found
          <div className="text-sm mt-2">Record payments for services using the form on the left</div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-200">
              <thead>
                <tr className="bg-gray-200 text-gray-700">
                  <th className="py-3 px-4 text-left">Payment #</th>
                  <th className="py-3 px-4 text-left">Service #</th>
                  <th className="py-3 px-4 text-left">Plate Number</th>
                  <th className="py-3 px-4 text-left">Driver</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-left">Payment Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.PaymentNumber} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">{payment.PaymentNumber}</td>
                    <td className="py-3 px-4">{payment.RecordNumber}</td>
                    <td className="py-3 px-4">{payment.PlateNumber}</td>
                    <td className="py-3 px-4">{payment.DriverName}</td>
                    <td className="py-3 px-4 text-right">{parseInt(payment.AmountPaid).toLocaleString()} RWF</td>
                    <td className="py-3 px-4">{new Date(payment.PaymentDate).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 text-sm text-gray-600 bg-gray-50 p-2 rounded">
            📊 Total payments: <strong>{payments.length}</strong>
          </div>
        </>
      )}
    </div>
  );
}

export default PaymentList;