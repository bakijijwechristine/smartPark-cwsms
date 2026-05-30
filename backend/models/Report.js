import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Reports({ showToast }) {
  const [date, setDate] = useState('');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    setDate(today);
    // Auto-load report on mount
    generateReport();
  }, []);

  const generateReport = async () => {
    setLoading(true);
    try {
      let url = 'http://localhost:5000/api/payments/daily-report';
      if (date) {
        url += `?date=${date}`;
      }
      
      console.log('Fetching:', url);
      const response = await axios.get(url);
      
      console.log('Response:', response.data);
      
      if (response.data.success) {
        setReportData(response.data.data || []);
        setSummary(response.data.summary);
        
        if (response.data.data && response.data.data.length > 0) {
          showToast(`Found ${response.data.data.length} records`, 'success');
        } else {
          showToast('No records found for this date', 'info');
        }
      }
    } catch (error) {
      console.error('Error:', error);
      showToast('Failed to generate report', 'error');
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = reportData.reduce((sum, item) => sum + parseFloat(item.AmountPaid || 0), 0);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Daily Reports</h2>
      
      <div className="mb-6 flex gap-4 items-end">
        <div className="flex-1">
          <label className="block text-gray-700 mb-2">Select Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>
        <button
          onClick={generateReport}
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
        >
          {loading ? 'Loading...' : 'Generate Report'}
        </button>
      </div>
      
      {summary && (
        <div className="mb-4 p-3 bg-blue-50 rounded">
          <p>📊 Summary for {summary.date}:</p>
          <p>Transactions: {summary.total_transactions} | Total: {summary.total_amount.toLocaleString()} RWF</p>
        </div>
      )}
      
      {reportData.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full border">
            <thead className="bg-gray-200">
              <tr>
                <th className="border p-2">Plate Number</th>
                <th className="border p-2">Package</th>
                <th className="border p-2">Description</th>
                <th className="border p-2">Amount (RWF)</th>
                <th className="border p-2">Payment Date</th>
              </tr>
            </thead>
            <tbody>
              {reportData.map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="border p-2">{item.PlateNumber}</td>
                  <td className="border p-2">{item.PackageName}</td>
                  <td className="border p-2">{item.PackageDescription || '-'}</td>
                  <td className="border p-2 text-right">{parseFloat(item.AmountPaid).toLocaleString()}</td>
                  <td className="border p-2">{new Date(item.PaymentDate).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-100 font-bold">
              <tr>
                <td colSpan="3" className="border p-2 text-right">Total:</td>
                <td className="border p-2 text-right">{totalAmount.toLocaleString()} RWF</td>
                <td className="border p-2"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        !loading && (
          <div className="text-center py-8 text-gray-500">
            No payment records found for this date
          </div>
        )
      )}
    </div>
  );
}

export default Reports;