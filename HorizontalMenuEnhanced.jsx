import React, { useState } from 'react';

const HorizontalMenuEnhanced = () => {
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
              group flex items-center px-4 py-2 rounded-lg font-medium text-sm
              transition-all duration-200 ease-out relative overflow-hidden
              ${
                activeTab === item.id
                  ? 'bg-white shadow-md text-gray-700'
                  : 'bg-transparent text-gray-500 hover:text-blue-600'
              }
              hover:scale-105
            `}
          >
            {/* Hover Background Effect */}
            <div className="absolute inset-0 bg-blue-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg" />
            
            {/* Content */}
            <div className="relative z-10 flex items-center">
              <i 
                className={`${item.iconClass} mr-2 transition-colors duration-200`}
                style={{ 
                  color: activeTab === item.id 
                    ? '#4B5563' 
                    : activeTab === item.id 
                      ? '#4B5563' 
                      : '#4B5563'
                }}
              />
              <span className="transition-colors duration-200">{item.label}</span>
            </div>
            
            {/* Active Indicator */}
            {activeTab === item.id && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default HorizontalMenuEnhanced;
