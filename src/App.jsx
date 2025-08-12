import React from 'react';
import NavigationMenu from './NavigationMenu';
import NavigationMenuEnhanced from './NavigationMenuEnhanced';

function App() {
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      {/* Basic Navigation Menu */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Basic Navigation Menu</h2>
        <NavigationMenu />
      </div>
      
      {/* Enhanced Navigation Menu */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Enhanced Navigation Menu</h2>
        <NavigationMenuEnhanced />
      </div>
      
      {/* Design Specifications */}
      <div className="bg-white rounded-lg p-6 shadow-md">
        <h3 className="text-lg font-semibold mb-3 text-gray-800">🎨 Tasarım Özellikleri</h3>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-gray-800 mb-2">✅ Active Button:</h4>
              <ul className="space-y-1 text-xs">
                <li>• Beyaz background</li>
                <li>• Rounded corners (rounded-lg)</li>
                <li>• Soft shadow (shadow-sm)</li>
                <li>• Dark blue text (#1E3A8A)</li>
                <li>• Padding: px-4 py-2</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-800 mb-2">✅ Inactive Button:</h4>
              <ul className="space-y-1 text-xs">
                <li>• Transparent background</li>
                <li>• Medium gray text (#6B7280)</li>
                <li>• Hover: dark blue (#1E3A8A)</li>
                <li>• Background stays transparent</li>
              </ul>
            </div>
          </div>
          <div>
            <h4 className="font-medium text-gray-800 mb-2">✅ Layout:</h4>
            <ul className="space-y-1 text-xs">
              <li>• Horizontal centering</li>
              <li>• Button spacing: gap-6</li>
              <li>• Icon-text gap: 0.5rem (mr-2)</li>
              <li>• React Icons: HiHome, HiUserGroup, HiPlus</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App; 