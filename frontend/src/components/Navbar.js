import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaCar, FaBox, FaClipboardList, FaCreditCard, FaChartBar, FaSignOutAlt } from 'react-icons/fa';

function Navbar({ onLogout }) {
  const location = useLocation();

  const navItems = [
    { path: '/cars', name: 'Car', icon: FaCar },
    { path: '/packages', name: 'Packages', icon: FaBox },
    { path: '/services', name: 'ServicePackage', icon: FaClipboardList },
    { path: '/payments', name: 'Payment', icon: FaCreditCard },
    { path: '/reports', name: 'Reports', icon: FaChartBar },
  ];

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center">
          <div className="text-xl font-bold py-4">
            SmartPark CWSMS
          </div>
          <div className="flex space-x-6">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-2 px-3 py-4 transition-colors ${
                  location.pathname === item.path
                    ? 'border-b-2 border-white bg-blue-700'
                    : 'hover:bg-blue-700'
                }`}
              >
                <item.icon />
                <span>{item.name}</span>
              </Link>
            ))}
            <button
              onClick={onLogout}
              className="flex items-center space-x-2 px-3 py-4 hover:bg-blue-700 transition-colors"
            >
              <FaSignOutAlt />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;