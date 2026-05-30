import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

function Bill({ showToast }) {
  const { recordNumber } = useParams();
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [printing, setPrinting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchBill();
  }, [recordNumber]);

  const fetchBill = async () => {
    try {
      console.log('Fetching bill for record:', recordNumber);
      const response = await axios.get(`http://localhost:5000/api/payments/bill/${recordNumber}`);
      console.log('Bill response:', response.data);
      
      if (response.data.success) {
        setBill(response.data.data);
      } else {
        showToast('Bill not found', 'error');
        navigate('/services');
      }
    } catch (error) {
      console.error('Error fetching bill:', error);
      showToast(error.response?.data?.message || 'Failed to load bill', 'error');
      navigate('/services');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    setPrinting(true);
    const printContent = document.getElementById('bill-content').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>SmartPark Bill - ${bill?.billNumber || 'Invoice'}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: Arial, Helvetica, sans-serif;
              padding: 20px;
              background: white;
            }
            .bill-container {
              max-width: 800px;
              margin: 0 auto;
              background: white;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .text-left { text-align: left; }
            .font-bold { font-weight: bold; }
            .mb-2 { margin-bottom: 8px; }
            .mb-4 { margin-bottom: 16px; }
            .mt-4 { margin-top: 16px; }
            .p-4 { padding: 16px; }
            .p-6 { padding: 24px; }
            .border { border: 1px solid #ddd; }
            .border-b { border-bottom: 1px solid #ddd; }
            .border-t { border-top: 1px solid #ddd; }
            .bg-gray-50 { background: #f9f9f9; }
            .bg-blue-600 { background: #2563eb; }
            .bg-green-50 { background: #f0fdf4; }
            .text-white { color: white; }
            .text-green-600 { color: #16a34a; }
            .text-green-700 { color: #15803d; }
            .text-gray-500 { color: #6b7280; }
            .text-gray-600 { color: #4b5563; }
            .text-gray-800 { color: #1f2937; }
            .rounded-lg { border-radius: 8px; }
            .shadow-lg { box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }
            .grid { display: grid; }
            .grid-cols-2 { grid-template-columns: repeat(2, 1fr); }
            .gap-4 { gap: 16px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { padding: 12px; text-align: left; }
            th { background: #f3f4f6; }
            @media print {
              body { padding: 0; margin: 0; }
              .no-print { display: none; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="bill-container">
            ${printContent}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            }
          <\/script>
        </body>
      </html>
    `);
    printWindow.document.close();
    setPrinting(false);
  };

  const handleDownloadPDF = async () => {
    // For PDF download, we'll use the print method
    handlePrint();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading bill...</p>
        </div>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">📄</div>
        <p className="text-red-500 text-lg">Bill not found</p>
        <p className="text-gray-500 mt-2">No bill found for service record #{recordNumber}</p>
        <button
          onClick={() => navigate('/services')}
          className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
        >
          Back to Services
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4">
      {/* Bill Content - This will be printed */}
      <div id="bill-content" className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6 text-center">
          <h1 className="text-3xl font-bold">SmartPark</h1>
          <p className="text-blue-100 mt-1">Car Washing Sales Management System</p>
          <p className="text-blue-100 text-sm mt-2">Rubavu District, Western Province, Rwanda</p>
          <p className="text-blue-100 text-sm">Tel: +250 788 123 456 | Email: info@smartpark.rw</p>
        </div>

        {/* Title */}
        <div className="border-b border-gray-200 bg-gray-50 p-4 text-center">
          <h2 className="text-2xl font-bold text-gray-800">SERVICE INVOICE / BILL</h2>
          <p className="text-gray-500 text-sm mt-1">Official Receipt</p>
        </div>

        {/* Bill Info */}
        <div className="p-6">
          <div className="grid grid-cols-2 gap-4 mb-6 pb-4 border-b border-gray-200">
            <div>
              <p className="text-sm text-gray-500">Bill Number:</p>
              <p className="font-bold text-lg text-blue-600">{bill.billNumber}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Generated Date:</p>
              <p className="font-semibold">{new Date(bill.generatedAt).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Service Record #:</p>
              <p className="font-semibold">{bill.RecordNumber}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Service Date:</p>
              <p className="font-semibold">{new Date(bill.ServiceDate).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Payment Status:</p>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                bill.PaymentNumber 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-yellow-100 text-yellow-700'
              }`}>
                {bill.PaymentNumber ? '✓ PAID' : '⏳ PENDING'}
              </span>
            </div>
          </div>

          {/* Customer Information */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-bold text-lg text-gray-800 mb-3">👤 Customer Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Driver Name:</p>
                <p className="font-semibold text-gray-800">{bill.DriverName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Phone Number:</p>
                <p className="font-semibold text-gray-800">{bill.PhoneNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Plate Number:</p>
                <p className="font-semibold text-gray-800">{bill.PlateNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Car Type:</p>
                <p className="font-semibold text-gray-800">{bill.CarType || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Service Details */}
          <div className="mb-6">
            <h3 className="font-bold text-lg text-gray-800 mb-3">🛠️ Service Details</h3>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="py-3 px-4 text-left">Package Name</th>
                    <th className="py-3 px-4 text-left">Description</th>
                    <th className="py-3 px-4 text-right">Amount (RWF)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t">
                    <td className="py-3 px-4 font-semibold">{bill.PackageName}</td>
                    <td className="py-3 px-4 text-gray-600">{bill.PackageDescription || '-'}</td>
                    <td className="py-3 px-4 text-right font-semibold">
                      {parseInt(bill.PackagePrice).toLocaleString()} RWF
                    </td>
                  </tr>
                </tbody>
                <tfoot className="bg-gray-50 border-t">
                  <tr>
                    <td colSpan="2" className="py-3 px-4 text-right font-bold">Total Amount:</td>
                    <td className="py-3 px-4 text-right font-bold text-green-600 text-lg">
                      {parseInt(bill.PackagePrice).toLocaleString()} RWF
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Payment Information */}
          {bill.PaymentNumber && (
            <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
              <h3 className="font-bold text-lg text-green-800 mb-3">💰 Payment Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-green-600">Payment Number:</p>
                  <p className="font-semibold text-green-700">{bill.PaymentNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-green-600">Payment Date:</p>
                  <p className="font-semibold text-green-700">
                    {bill.PaymentDate ? new Date(bill.PaymentDate).toLocaleString() : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-green-600">Amount Paid:</p>
                  <p className="font-bold text-green-700 text-xl">
                    {bill.AmountPaid ? parseInt(bill.AmountPaid).toLocaleString() : parseInt(bill.PackagePrice).toLocaleString()} RWF
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="mt-8 pt-4 border-t-2 border-gray-300 text-center">
            <p className="text-gray-600 font-semibold">Thank you for choosing SmartPark!</p>
            <p className="text-sm text-gray-400 mt-2">
              This is a computer-generated invoice. No signature required.
            </p>
            <div className="mt-4 text-xs text-gray-400">
              <p>SmartPark - Quality Car Care Service</p>
              <p>Working Hours: Monday - Sunday (8:00 AM - 8:00 PM)</p>
              <p>📍 Location: Rubavu District, Western Province, Rwanda</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons - These won't print */}
      <div className="mt-6 flex justify-center gap-4 no-print">
        <button
          onClick={handlePrint}
          disabled={printing}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          🖨️ {printing ? 'Preparing...' : 'Print / Save as PDF'}
        </button>
        <button
          onClick={() => navigate('/services')}
          className="bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
        >
          ← Back to Services
        </button>
      </div>
      
      {/* Print Hint */}
      <div className="mt-4 text-center text-sm text-gray-400 no-print">
        💡 Tip: Click "Print" then choose "Save as PDF" to download the bill
      </div>
    </div>
  );
}

export default Bill;