import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// API Base URL - Change this to your Railway deployment URL
const API_BASE_URL = __DEV__ 
  ? 'https://a5a98a999689.ngrok-free.app/api'  // Development
  : 'https://a5a98a999689.ngrok-free.app/api'; // Production

class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      async (config) => {
        const token = await AsyncStorage.getItem('authToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          await AsyncStorage.removeItem('authToken');
          await AsyncStorage.removeItem('userData');
          // You can add navigation to login screen here if needed
        }
        return Promise.reject(error);
      }
    );
  }

  // Authentication methods
  async login(email, password) {
    try {
      const response = await this.api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      // Store token and user data
      await AsyncStorage.setItem('authToken', token);
      await AsyncStorage.setItem('userData', JSON.stringify(user));
      
      return { success: true, user, token };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed' 
      };
    }
  }

  async register(email, password, name) {
    try {
      const response = await this.api.post('/auth/register', { 
        email, 
        password, 
        name 
      });
      const { token, user } = response.data;
      
      // Store token and user data
      await AsyncStorage.setItem('authToken', token);
      await AsyncStorage.setItem('userData', JSON.stringify(user));
      
      return { success: true, user, token };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Registration failed' 
      };
    }
  }

  async logout() {
    try {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userData');
      return { success: true };
    } catch (error) {
      return { success: false, error: 'Logout failed' };
    }
  }

  async getCurrentUser() {
    try {
      const response = await this.api.get('/auth/me');
      return { success: true, user: response.data.user };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to get user' 
      };
    }
  }

  // Chat methods
  async sendMessage(message) {
    try {
      const response = await this.api.post('/chat', { message });
      return { 
        success: true, 
        message: response.data.message,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to send message' 
      };
    }
  }

  // User management methods (Admin only)
  async getAllUsers(page = 1, limit = 10, search = '') {
    try {
      const response = await this.api.get('/users', {
        params: { page, limit, search }
      });
      return { 
        success: true, 
        users: response.data.users,
        pagination: response.data.pagination
      };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch users' 
      };
    }
  }

  async getUserStats() {
    try {
      const response = await this.api.get('/users/stats/overview');
      return { success: true, stats: response.data };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch stats' 
      };
    }
  }

  async updateUserRole(userId, role) {
    try {
      const response = await this.api.patch(`/users/${userId}/role`, { role });
      return { success: true, user: response.data.user };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to update user role' 
      };
    }
  }

  async deleteUser(userId) {
    try {
      await this.api.delete(`/users/${userId}`);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to delete user' 
      };
    }
  }

  // Utility methods
  async checkConnection() {
    try {
      await this.api.get('/health');
      return true;
    } catch (error) {
      return false;
    }
  }
}

export default new ApiService();