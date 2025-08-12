import React from 'react';
import HorizontalMenu from './HorizontalMenu';
import HorizontalMenuEnhanced from './HorizontalMenuEnhanced';

function App() {
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      {/* Basic Horizontal Menu */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Basic Horizontal Menu</h2>
        <HorizontalMenu />
      </div>
      
      {/* Enhanced Horizontal Menu */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Enhanced Horizontal Menu</h2>
        <HorizontalMenuEnhanced />
      </div>
      
      {/* Usage Instructions */}
      <div className="bg-white rounded-lg p-6 shadow-md">
        <h3 className="text-lg font-semibold mb-3 text-gray-800">📋 Kullanım Talimatları</h3>
        <div className="space-y-2 text-sm text-gray-600">
          <p><strong>1.</strong> Component'i import edin: <code className="bg-gray-100 px-2 py-1 rounded">import HorizontalMenu from './HorizontalMenu'</code></p>
          <p><strong>2.</strong> JSX'te kullanın: <code className="bg-gray-100 px-2 py-1 rounded">&lt;HorizontalMenu /&gt;</code></p>
          <p><strong>3.</strong> Tailwind CSS kurulu olmalı</p>
          <p><strong>4.</strong> FontAwesome ikonları için CSS link ekleyin</p>
        </div>
      </div>
    </div>
  );
}

export default App;
