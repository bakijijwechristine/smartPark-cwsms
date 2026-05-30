import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

function Reports() {
  const [date, setDate] = useState('');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    if (!date) {
      toast.error('Please select a date');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.get(`http://localhost:5000/api/payments/daily-report?date=${date}`);
      setReportData(response.data.data);
      if (response.data.data.length === 0) {
        toast.info('No records found for this date');
      }
    } catch (error) {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = reportData.reduce((sum, item) => sum + parseFloat(item.AmountPaid), 0);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Daily Reports</h2>
      
      <div className="mb-8 flex gap-4 items-end">
        <div className="flex-1">
          <label className="block text-gray-700 mb-2">Select Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          onClick={generateReport}
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-300"
        >
          {loading ? 'Generating...' : 'Generate Report'}
        </button>
      </div>
      
      {reportData.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border">
              <thead>
                <tr className="bg-gray-200 text-gray-700">
                  <th className="py-3 px-4 text-left border">Plate Number</th>
                  <th className="py-3 px-4 text-left border">Package Name</th>
                  <th className="py-3 px-4 text-left border">Package Description</th>
                  <th className="py-3 px-4 text-right border">Amount Paid (RWF)</th>
                  <th className="py-3 px-4 text-left border">Payment Date</th>
                </tr>
              </thead>
              <tbody>
                {reportData.map((item, index) => (
                  <tr key={index} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 border">{item.PlateNumber}</td>
                    <td className="py-3 px-4 border">{item.PackageName}</td>
                    <td className="py-3 px-4 border">{item.PackageDescription}</td>
                    <td className="py-3 px-4 text-right border">{parseFloat(item.AmountPaid).toLocaleString()} RWF</td>
                    <td className="py-3 px-4 border">{new Date(item.PaymentDate).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 font-bold">
                  <td colSpan="3" className="py-3 px-4 text-right border">Total:</td>
                  <td className="py-3 px-4 text-right border">{totalAmount.toLocaleString()} RWF</td>
                  <td className="py-3 px-4 border"></td>
                </tr>
              </tfoot>
            </table>
          </div>
          
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="font-bold text-lg text-green-800">Report Summary</h3>
            <p className="text-green-700">Total Transactions: {reportData.length}</p>
            <p className="text-green-700">Total Revenue: {totalAmount.toLocaleString()} RWF</p>
            <p className="text-green-700">Report Date: {new Date(date).toLocaleDateString()}</p>
          </div>
        </>
      )}
    </div>
  );
}

export default Reports;