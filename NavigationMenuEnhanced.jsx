import React, { useState } from 'react';
import { HiHome, HiUserGroup, HiPlus } from 'react-icons/hi';

const NavigationMenuEnhanced = () => {
  const [activeTab, setActiveTab] = useState('home');

  const menuItems = [
    {
      id: 'home',
      label: 'Ana Sayfa',
      icon: HiHome
    },
    {
      id: 'loadboard',
      label: 'Yük Panosu',
      icon: HiUserGroup
    },
    {
      id: 'create',
      label: 'İlan Oluştur',
      icon: HiPlus
    }
  ];

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    console.log(`✅ Switched to: ${tabId}`);
  };

  return (
    <div className="flex justify-center py-4">
      <div className="flex gap-6">
        {menuItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              className={`
                group flex items-center px-4 py-2 rounded-lg font-medium text-sm
                transition-all duration-200 ease-out relative overflow-hidden
                ${
                  isActive
                    ? 'bg-white shadow-sm text-blue-900'
                    : 'bg-transparent text-gray-500 hover:text-blue-900'
                }
              `}
            >
              {/* Hover Background Effect for Non-Active Tabs */}
              {!isActive && (
                <div className="absolute inset-0 bg-blue-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg" />
              )}
              
              {/* Content */}
              <div className="relative z-10 flex items-center">
                <IconComponent 
                  className={`mr-2 transition-colors duration-200 ${
                    isActive ? 'text-blue-900' : 'text-gray-500 group-hover:text-blue-900'
                  }`}
                  size={20}
                />
                <span className="transition-colors duration-200">{item.label}</span>
              </div>
              
              {/* Active Indicator */}
              {isActive && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-900 rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default NavigationMenuEnhanced;
