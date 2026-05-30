import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

function CarList({ refreshTrigger, showToast }) {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCars = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:5000/api/cars');
      
      if (response.data.success && Array.isArray(response.data.data)) {
        setCars(response.data.data);
      } else {
        setCars([]);
      }
    } catch (error) {
      console.error('Failed to fetch cars:', error);
      if (showToast) {
        showToast('Failed to fetch cars', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchCars();
  }, [fetchCars, refreshTrigger]);

  if (loading && cars.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Registered Cars</h2>
        <div className="text-center py-8 text-gray-500">Loading cars...</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Registered Cars</h2>
        <button
          onClick={fetchCars}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
        >
          🔄 Refresh
        </button>
      </div>
      
      {cars.length === 0 ? (
        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
          🚗 No cars registered yet
          <div className="text-sm mt-2">Add your first car using the form on the left</div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-200">
              <thead>
                <tr className="bg-gray-200 text-gray-700">
                  <th className="py-3 px-4 text-left border-b">Plate Number</th>
                  <th className="py-3 px-4 text-left border-b">Car Type</th>
                  <th className="py-3 px-4 text-left border-b">Size</th>
                  <th className="py-3 px-4 text-left border-b">Driver Name</th>
                  <th className="py-3 px-4 text-left border-b">Phone Number</th>
                </tr>
              </thead>
              <tbody>
                {cars.map((car) => (
                  <tr key={car.PlateNumber} className="hover:bg-gray-50">
                    <td className="py-3 px-4 border-b font-medium">{car.PlateNumber}</td>
                    <td className="py-3 px-4 border-b">{car.CarType}</td>
                    <td className="py-3 px-4 border-b">{car.CarSize}</td>
                    <td className="py-3 px-4 border-b">{car.DriverName}</td>
                    <td className="py-3 px-4 border-b">{car.PhoneNumber}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 text-sm text-gray-600 bg-gray-50 p-2 rounded">
            📊 Total registered cars: <strong>{cars.length}</strong>
          </div>
        </>
      )}
    </div>
  );
}

export default CarList;