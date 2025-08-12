import React, { useState } from 'react';

const HorizontalMenu = () => {
  const [activeTab, setActiveTab] = useState('home');

  const menuItems = [
    {
      id: 'home',
      label: 'Ana Sayfa',
      icon: '🏠',
      iconClass: 'fas fa-home'
    },
    {
      id: 'loadboard',
      label: 'Yük Panosu',
      icon: '👥',
      iconClass: 'fas fa-users'
    },
    {
      id: 'create',
      label: 'İlan Oluştur',
      icon: '➕',
      iconClass: 'fas fa-plus'
    }
  ];

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    console.log(`✅ Switched to: ${tabId}`);
  };

  return (
    <div className="flex justify-center py-4">
      <div className="flex space-x-4 bg-white/80 backdrop-blur-sm rounded-xl p-2 shadow-lg">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleTabClick(item.id)}
            className={`
              flex items-center px-4 py-2 rounded-lg font-medium text-sm
              transition-all duration-200 ease-out
              ${
                activeTab === item.id
                  ? 'bg-white shadow-md text-gray-700'
                  : 'bg-transparent text-gray-500 hover:text-blue-600'
              }
              hover:scale-105
            `}
          >
            <i 
              className={`${item.iconClass} mr-2 text-gray-500 group-hover:text-blue-600`}
              style={{ color: activeTab === item.id ? '#4B5563' : '#4B5563' }}
            />
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default HorizontalMenu;
