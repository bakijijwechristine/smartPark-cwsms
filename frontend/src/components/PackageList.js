import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

function PackageList({ refreshTrigger, showToast }) {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:5000/api/packages');
      console.log('Fetched packages:', response.data);
      
      if (response.data.success && Array.isArray(response.data.data)) {
        setPackages(response.data.data);
      } else {
        setPackages([]);
      }
    } catch (error) {
      console.error('Failed to fetch packages:', error);
      if (showToast) {
        showToast('Failed to fetch packages', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages, refreshTrigger]);

  if (loading && packages.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Package List</h2>
        <div className="text-center py-8 text-gray-500">Loading packages...</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Package List</h2>
        <button
          onClick={fetchPackages}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
        >
          🔄 Refresh
        </button>
      </div>
      
      {packages.length === 0 ? (
        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
          📦 No packages available
          <div className="text-sm mt-2">Add your first package using the form on the left</div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-200">
              <thead>
                <tr className="bg-gray-200 text-gray-700">
                  <th className="py-3 px-4 text-left border-b">Package Name</th>
                  <th className="py-3 px-4 text-left border-b">Description</th>
                  <th className="py-3 px-4 text-right border-b">Price (RWF)</th>
                </tr>
              </thead>
              <tbody>
                {packages.map((pkg) => (
                  <tr key={pkg.PackageNumber} className="hover:bg-gray-50">
                    <td className="py-3 px-4 border-b font-medium">{pkg.PackageName}</td>
                    <td className="py-3 px-4 border-b">{pkg.PackageDescription || '-'}</td>
                    <td className="py-3 px-4 text-right border-b">{parseInt(pkg.PackagePrice).toLocaleString()} RWF</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 text-sm text-gray-600 bg-gray-50 p-2 rounded">
            📊 Total packages: <strong>{packages.length}</strong>
          </div>
        </>
      )}
    </div>
  );
}

export default PackageList;