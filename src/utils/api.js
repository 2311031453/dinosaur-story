import { getAuthToken, getAuthHeader, logout } from './auth.js';
import { storyDB, SyncManager } from './db.js';

const API_BASE_URL = 'https://story-api.dicoding.dev/v1';

// Enhanced API request dengan offline support
async function apiRequest(url, options = {}) {
  const token = getAuthToken();
  
  const headers = {
    ...options.headers,
    ...getAuthHeader()
  };

  // Remove Content-Type for FormData
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  } else if (options.body && typeof options.body === 'object') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(`${API_BASE_URL}${url}`, config);
    let result;
    
    try {
      result = await response.json();
    } catch (parseError) {
      throw new Error('Invalid response from server');
    }

    if (!response.ok) {
      if (response.status === 401) {
        logout();
        throw new Error('Session expired. Please login again.');
      }
      throw new Error(result.message || `API request failed with status ${response.status}`);
    }

    if (result.error === false) {
      return result;
    } else {
      throw new Error(result.message || 'Unknown API error');
    }
  } catch (error) {
    console.error('API Request error:', error);
    
    // Jika offline, simpan ke IndexedDB untuk sync nanti
    if (error.name === 'TypeError' && error.message.includes('fetch') && url === '/stories' && options.method === 'POST') {
      throw new Error('OFFLINE_MODE');
    }
    
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your internet connection.');
    }
    throw error;
  }
}

// Auth API
export async function register(userData) {
  if (!userData.name || !userData.email || !userData.password) {
    throw new Error('Name, email, and password are required');
  }
  
  if (userData.password.length < 6) {
    throw new Error('Password must be at least 6 characters long');
  }
  
  return await apiRequest('/register', {
    method: 'POST',
    body: userData
  });
}

export async function login(credentials) {
  if (!credentials.email || !credentials.password) {
    throw new Error('Email and password are required');
  }
  
  return await apiRequest('/login', {
    method: 'POST',
    body: credentials
  });
}

// Stories API dengan offline support
export async function getStories() {
  const token = getAuthToken();
  const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
  
  try {
    const response = await fetch(`${API_BASE_URL}/stories`, { headers });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const result = await response.json();
    
    if (result.error === false && Array.isArray(result.listStory)) {
      // Save to IndexedDB untuk offline access
      try {
        await storyDB.saveStories(result.listStory);
      } catch (dbError) {
        console.warn('Failed to save stories to IndexedDB:', dbError);
      }
      
      return result.listStory;
    } else {
      if (result.message === 'Token tidak valid' || result.message === 'Missing authentication') {
        // Fallback to IndexedDB jika tidak ada token
        try {
          const offlineStories = await storyDB.getAllStories();
          return offlineStories;
        } catch (error) {
          return [];
        }
      }
      throw new Error(result.message || 'Invalid stories data received');
    }
  } catch (error) {
    console.error('Error fetching stories:', error);
    
    // Fallback to IndexedDB ketika offline
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      try {
        console.log('Offline mode: Loading stories from IndexedDB');
        const offlineStories = await storyDB.getAllStories();
        return offlineStories;
      } catch (dbError) {
        console.error('Error loading offline stories:', dbError);
        return [];
      }
    }
    
    return [];
  }
}

export async function getStory(id) {
  if (!id) {
    throw new Error('Story ID is required');
  }
  
  // Coba ambil dari API dulu
  try {
    const result = await apiRequest(`/stories/${id}`);
    
    if (!result.story || typeof result.story !== 'object') {
      throw new Error('Invalid story data received');
    }
    
    return result.story;
  } catch (error) {
    // Fallback ke IndexedDB jika offline
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      console.log('Offline mode: Loading story from IndexedDB');
      const story = await storyDB.getStory(id);
      if (story) {
        return story;
      }
    }
    throw error;
  }
}

export async function addStory(formData) {
  const token = getAuthToken();
  if (!token) {
    throw new Error('Please login to add a story');
  }

  const description = formData.get('description');
  const photo = formData.get('photo');
  
  if (!description || !photo) {
    throw new Error('Description and photo are required');
  }

  try {
    return await apiRequest('/stories', {
      method: 'POST',
      body: formData
    });
  } catch (error) {
    if (error.message === 'OFFLINE_MODE') {
      // Simpan ke IndexedDB untuk sync nanti
      const storyData = {
        description: formData.get('description'),
        lat: formData.get('lat'),
        lon: formData.get('lon'),
        createdAt: new Date().toISOString()
      };

      // Convert photo to base64 untuk offline storage
      if (photo instanceof File) {
        const reader = new FileReader();
        storyData.photo = await new Promise((resolve) => {
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(photo);
        });
      }

      const localId = await storyDB.saveOfflineStory(storyData);
      
      // Request background sync
      if ('sync' in registration) {
        await registration.sync.register('sync-offline-stories');
      }

      throw new Error('OFFLINE_SAVED');
    }
    throw error;
  }
}

// Sync offline stories
export async function syncOfflineStories() {
  return await SyncManager.syncOfflineStories();
}