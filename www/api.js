// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// API Helper Functions
class API {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = localStorage.getItem('token');
  }

  // Set authentication token
  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  // Clear authentication token
  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
  }

  // Get headers for API requests
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  // Make API request
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      headers: this.getHeaders(),
      ...options
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'API request failed');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Authentication APIs
  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  async login(credentials) {
    const response = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });

    if (response.success && response.data.token) {
      this.setToken(response.data.token);
    }

    return response;
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearToken();
    }
  }

  async getCurrentUser() {
    return this.request('/auth/me');
  }

  // User APIs
  async updateProfile(profileData) {
    return this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
  }

  async updateLocation(locationData) {
    return this.request('/users/location', {
      method: 'PUT',
      body: JSON.stringify(locationData)
    });
  }

  // Vehicle APIs
  async getVehicleTypes() {
    return this.request('/vehicles/types');
  }

  async calculatePricing(params) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/vehicles/pricing?${queryString}`);
  }

  async checkAvailability(params) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/vehicles/availability?${queryString}`);
  }

  // Trip APIs
  async createTrip(tripData) {
    return this.request('/trips', {
      method: 'POST',
      body: JSON.stringify(tripData)
    });
  }

  async getTrips(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/trips?${queryString}`);
  }

  async getTrip(tripId) {
    return this.request(`/trips/${tripId}`);
  }

  async cancelTrip(tripId) {
    return this.request(`/trips/${tripId}/cancel`, {
      method: 'PUT'
    });
  }

  async rateTrip(tripId, ratingData) {
    return this.request(`/trips/${tripId}/rate`, {
      method: 'POST',
      body: JSON.stringify(ratingData)
    });
  }

  async getTripStats(timeRange = '30d') {
    return this.request(`/trips/stats?timeRange=${timeRange}`);
  }

  // Driver APIs
  async getNearbyTrips(location) {
    const queryString = new URLSearchParams(location).toString();
    return this.request(`/drivers/nearby-trips?${queryString}`);
  }

  async acceptTrip(tripId) {
    return this.request(`/drivers/accept-trip/${tripId}`, {
      method: 'POST'
    });
  }

  async updateTripStatus(tripId, statusData) {
    return this.request(`/drivers/trip-status/${tripId}`, {
      method: 'PUT',
      body: JSON.stringify(statusData)
    });
  }

  async getDriverTrips(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/drivers/my-trips?${queryString}`);
  }

  async updateDriverLocation(locationData) {
    return this.request('/drivers/location', {
      method: 'PUT',
      body: JSON.stringify(locationData)
    });
  }

  async getDriverEarnings(timeRange = '30d') {
    return this.request(`/drivers/earnings?timeRange=${timeRange}`);
  }

  // Payment APIs
  async processPayment(tripId, paymentData) {
    return this.request(`/payments/process/${tripId}`, {
      method: 'POST',
      body: JSON.stringify(paymentData)
    });
  }

  async getPaymentHistory(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/payments/history?${queryString}`);
  }

  async getPaymentStats(timeRange = '30d') {
    return this.request(`/payments/statistics?timeRange=${timeRange}`);
  }

  async requestRefund(tripId, refundData) {
    return this.request(`/payments/refund/${tripId}`, {
      method: 'POST',
      body: JSON.stringify(refundData)
    });
  }

  // Health check
  async healthCheck() {
    try {
      const response = await fetch('http://localhost:3000/health');
      return response.ok;
    } catch (error) {
      return false;
    }
  }
}

// Create global API instance
const api = new API();

// Export for use in other files
window.api = api;

// Auto-login if token exists
document.addEventListener('DOMContentLoaded', async () => {
  if (api.token) {
    try {
      const response = await api.getCurrentUser();
      if (response.success) {
        window.currentUser = response.data.user;
        console.log('Auto-login successful:', window.currentUser.name);
      } else {
        api.clearToken();
      }
    } catch (error) {
      console.error('Auto-login failed:', error);
      api.clearToken();
    }
  }
});

// Export API class for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = API;
} 