import React, { useState, useEffect, useRef, useCallback } from 'react';
import CargoModal from './CargoModal';

// Define proper types for better type safety
interface AppProps {}

type EventHandler = (e: Event) => void;
type TouchEventHandler = (e: TouchEvent) => void;

const App: React.FC<AppProps> = () => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const listenerAdded = useRef<boolean>(false);
  const cleanupFunctions = useRef<Array<() => void>>([]);
  const timeoutIds = useRef<NodeJS.Timeout[]>([]);
  const intervalIds = useRef<NodeJS.Timeout[]>([]);

  // Memoized modal handlers for better performance
  const openModal = useCallback(() => {
    console.log('Opening cargo modal');
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    console.log('Closing cargo modal');
    setIsModalOpen(false);
  }, []);

  // Expose global functions with proper cleanup
  useEffect(() => {
    // Add global functions to window
    window.openCargoModal = openModal;
    window.forceOpenModal = openModal;
    
    // Store cleanup function
    const cleanup = () => {
      delete window.openCargoModal;
      delete window.forceOpenModal;
    };
    
    cleanupFunctions.current.push(cleanup);
    
    return cleanup;
  }, [openModal]);

  // Optimized button listener setup
  useEffect(() => {
    console.log('React App component mounted');
    
    const setupButtonListener = (): boolean => {
      try {
        // Prevent duplicate listeners
        if (listenerAdded.current) return true;
        
        const callVehicleBtn = document.getElementById('callVehicleBtn');
        
        if (!callVehicleBtn) {
          console.log('callVehicleBtn not found yet');
          return false;
        }
        
        console.log('callVehicleBtn found, setting up listeners');
        
        // Unified event handler with better error handling
        const handleInteraction: EventHandler = (e: Event) => {
          try {
            e.preventDefault();
            e.stopPropagation();
            console.log('Button interaction detected - opening modal');
            openModal();
          } catch (error) {
            console.error('Error in interaction handler:', error);
            // Fallback with error boundary
            try {
              setIsModalOpen(true);
            } catch (fallbackError) {
              console.error('Fallback also failed:', fallbackError);
            }
          }
        };

        const handleTouch: TouchEventHandler = (e: TouchEvent) => {
          try {
            e.preventDefault();
            e.stopPropagation();
            console.log('Touch interaction detected - opening modal');
            openModal();
          } catch (error) {
            console.error('Error in touch handler:', error);
            // Fallback with error boundary
            try {
              setIsModalOpen(true);
            } catch (fallbackError) {
              console.error('Touch fallback also failed:', fallbackError);
            }
          }
        };
        
        // Add event listeners with proper options
        callVehicleBtn.addEventListener('click', handleInteraction, { passive: false });
        callVehicleBtn.addEventListener('touchstart', handleTouch, { passive: false });
        callVehicleBtn.addEventListener('touchend', handleTouch, { passive: false });
        
        // Store cleanup function for these specific listeners
        const listenerCleanup = () => {
          callVehicleBtn.removeEventListener('click', handleInteraction);
          callVehicleBtn.removeEventListener('touchstart', handleTouch);
          callVehicleBtn.removeEventListener('touchend', handleTouch);
        };
        
        cleanupFunctions.current.push(listenerCleanup);
        
        listenerAdded.current = true;
        console.log('Event listeners successfully added to callVehicleBtn');
        
        return true;
      } catch (error) {
        console.error('Error setting up button listener:', error);
        return false;
      }
    };

    // Optimized retry logic with proper cleanup
    const attemptSetup = () => {
      if (setupButtonListener()) {
        return; // Success, no need for retries
      }
      
      // Single timeout for delayed retry
      const timeoutId = setTimeout(() => {
        if (!listenerAdded.current && setupButtonListener()) {
          return; // Success on retry
        }
        
        // DOM load listener as final fallback
        const loadHandler = () => {
          setupButtonListener();
        };
        
        window.addEventListener('load', loadHandler, { once: true });
        
        cleanupFunctions.current.push(() => {
          window.removeEventListener('load', loadHandler);
        });
        
      }, 100);
      
      timeoutIds.current.push(timeoutId);
    };
    
    // Start setup process
    attemptSetup();
    
    // Cleanup function for this effect
    return () => {
      // Clear all timeouts
      timeoutIds.current.forEach(clearTimeout);
      timeoutIds.current = [];
      
      // Clear all intervals
      intervalIds.current.forEach(clearInterval);
      intervalIds.current = [];
    };
  }, [openModal]); // Include openModal in dependencies

  // Global cleanup effect
  useEffect(() => {
    return () => {
      // Clean up all registered cleanup functions
      cleanupFunctions.current.forEach(cleanup => {
        try {
          cleanup();
        } catch (error) {
          console.error('Error during cleanup:', error);
        }
      });
      cleanupFunctions.current = [];
      
      // Clear any remaining timeouts and intervals
      timeoutIds.current.forEach(clearTimeout);
      intervalIds.current.forEach(clearInterval);
      
      // Reset refs
      listenerAdded.current = false;
    };
  }, []);

  return (
    <CargoModal 
      isOpen={isModalOpen} 
      onClose={closeModal}
    />
  );
};

export default App;