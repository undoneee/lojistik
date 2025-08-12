// API Client - Martı Lojistik
class API {
    constructor() {
        this.baseURL = 'http://localhost:3000/api';
        this.token = localStorage.getItem('authToken');
    }

    // Token yönetimi
    setToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
    }

    clearToken() {
        this.token = null;
        localStorage.removeItem('authToken');
    }

    // HTTP headers
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        return headers;
    }

    // Genel request fonksiyonu
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        
        const config = {
            headers: this.getHeaders(),
            ...options
        };

        try {
            const response = await fetch(url, config);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    }

    // Auth endpoints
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

        if (response.token) {
            this.setToken(response.token);
        }

        return response;
    }

    async logout() {
        try {
            await this.request('/auth/logout', { method: 'POST' });
        } finally {
            this.clearToken();
        }
    }

    // User endpoints
    async getCurrentUser() {
        return this.request('/users/me');
    }

    async updateProfile(profileData) {
        return this.request('/users/me', {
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

    // Vehicle endpoints
    async getVehicleTypes() {
        return this.request('/vehicles/types');
    }

    async calculatePricing(params) {
        return this.request('/vehicles/pricing', {
            method: 'POST',
            body: JSON.stringify(params)
        });
    }

    async checkAvailability(params) {
        return this.request('/vehicles/availability', {
            method: 'POST',
            body: JSON.stringify(params)
        });
    }

    // Trip endpoints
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

    // Analytics endpoints
    async getTripStats(timeRange = '30d') {
        return this.request(`/analytics/trips?range=${timeRange}`);
    }

    // Driver endpoints
    async getNearbyTrips(location) {
        return this.request('/drivers/nearby-trips', {
            method: 'POST',
            body: JSON.stringify(location)
        });
    }

    async acceptTrip(tripId) {
        return this.request(`/drivers/trips/${tripId}/accept`, {
            method: 'PUT'
        });
    }

    async updateTripStatus(tripId, statusData) {
        return this.request(`/drivers/trips/${tripId}/status`, {
            method: 'PUT',
            body: JSON.stringify(statusData)
        });
    }

    async getDriverTrips(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/drivers/trips?${queryString}`);
    }

    async updateDriverLocation(locationData) {
        return this.request('/drivers/location', {
            method: 'PUT',
            body: JSON.stringify(locationData)
        });
    }

    async getDriverEarnings(timeRange = '30d') {
        return this.request(`/drivers/earnings?range=${timeRange}`);
    }

    // Payment endpoints
    async processPayment(tripId, paymentData) {
        return this.request(`/payments/process`, {
            method: 'POST',
            body: JSON.stringify({ tripId, ...paymentData })
        });
    }

    async getPaymentHistory(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/payments/history?${queryString}`);
    }

    async getPaymentStats(timeRange = '30d') {
        return this.request(`/payments/stats?range=${timeRange}`);
    }

    async requestRefund(tripId, refundData) {
        return this.request('/payments/refund', {
            method: 'POST',
            body: JSON.stringify({ tripId, ...refundData })
        });
    }

    // Health check
    async healthCheck() {
        return this.request('/health');
    }
}

// Global API instance
const api = new API();

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
}

console.log('🌐 API Client hazır');