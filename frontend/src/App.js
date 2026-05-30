import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';

// Import components
import Login from './components/Login';
import CarForm from './components/CarForm';
import CarList from './components/CarList';
import PackageForm from './components/PackageForm';
import PackageList from './components/PackageList';
import ServiceForm from './components/ServiceForm';
import ServiceList from './components/ServiceList';
import PaymentForm from './components/PaymentForm';
import PaymentList from './components/PaymentList';
import Reports from './components/Reports';
import Bill from './components/Bill';

function Navbar({ onLogout }) {
  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center flex-wrap">
          <div className="text-xl font-bold py-4">SmartPark CWSMS</div>
          <div className="flex flex-wrap space-x-4">
            <Link to="/cars" className="px-3 py-4 hover:bg-blue-700 transition">Car</Link>
            <Link to="/packages" className="px-3 py-4 hover:bg-blue-700 transition">Packages</Link>
            <Link to="/services" className="px-3 py-4 hover:bg-blue-700 transition">ServicePackage</Link>
            <Link to="/payments" className="px-3 py-4 hover:bg-blue-700 transition">Payment</Link>
            <Link to="/reports" className="px-3 py-4 hover:bg-blue-700 transition">Reports</Link>
            <button onClick={onLogout} className="px-3 py-4 hover:bg-blue-700 transition">Logout</button>
          </div>
        </div>
      </div>
    </nav>
  );
}

const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';
  
  return (
    <div className={`fixed top-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-fade-in`}>
      {message}
    </div>
  );
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [toast, setToast] = useState(null);
  
  // Refresh triggers for all components
  const [refreshCarList, setRefreshCarList] = useState(0);
  const [refreshPackageList, setRefreshPackageList] = useState(0);
  const [refreshServiceList, setRefreshServiceList] = useState(0);
  const [refreshPaymentList, setRefreshPaymentList] = useState(0);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const refreshCars = () => {
    setRefreshCarList(prev => prev + 1);
  };

  const refreshPackages = () => {
    setRefreshPackageList(prev => prev + 1);
  };

  const refreshServices = () => {
    setRefreshServiceList(prev => prev + 1);
  };

  const refreshPayments = () => {
    setRefreshPaymentList(prev => prev + 1);
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) setIsAuthenticated(true);
  }, []);

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} showToast={showToast} />;
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        <Navbar onLogout={() => {
          localStorage.removeItem('token');
          setIsAuthenticated(false);
          showToast('Logged out successfully', 'success');
        }} />
        <div className="container mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Navigate to="/cars" />} />
            
            <Route path="/cars" element={
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <CarForm onCarAdded={refreshCars} showToast={showToast} />
                <CarList refreshTrigger={refreshCarList} showToast={showToast} />
              </div>
            } />
            
            <Route path="/packages" element={
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <PackageForm onPackageAdded={refreshPackages} showToast={showToast} />
                <PackageList refreshTrigger={refreshPackageList} showToast={showToast} />
              </div>
            } />
            
            <Route path="/services" element={
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <ServiceForm onServiceAdded={refreshServices} showToast={showToast} />
                <ServiceList refreshTrigger={refreshServiceList} showToast={showToast} />
              </div>
            } />
            
            <Route path="/payments" element={
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <PaymentForm onPaymentAdded={refreshPayments} showToast={showToast} />
                <PaymentList refreshTrigger={refreshPaymentList} showToast={showToast} />
              </div>
            } />
            
            <Route path="/reports" element={<Reports showToast={showToast} />} />
            <Route path="/bill/:recordNumber" element={<Bill showToast={showToast} />} />
          </Routes>
        </div>
        {toast && (
          <Toast 
            message={toast.message} 
            type={toast.type} 
            onClose={() => setToast(null)} 
          />
        )}
      </div>
    </Router>
  );
}

export default App;