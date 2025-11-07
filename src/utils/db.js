// IndexedDB utility untuk offline storage dan sync
const DB_NAME = 'DinoStoriesDB';
const DB_VERSION = 3;
const STORE_NAME = 'stories';
const OFFLINE_STORE_NAME = 'offlineStories';

class StoryDB {
  constructor() {
    this.db = null;
    this.init();
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('IndexedDB error:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('IndexedDB initialized successfully');
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Create stories store
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt', { unique: false });
          store.createIndex('name', 'name', { unique: false });
        }

        // Create offline stories store
        if (!db.objectStoreNames.contains(OFFLINE_STORE_NAME)) {
          const offlineStore = db.createObjectStore(OFFLINE_STORE_NAME, { 
            keyPath: 'localId', 
            autoIncrement: true 
          });
          offlineStore.createIndex('status', 'status', { unique: false });
          offlineStore.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };
    });
  }

  // CRUD operations untuk stories
  async getAllStories() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async getStory(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async saveStories(stories) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      // Clear existing stories
      store.clear();

      // Add new stories
      stories.forEach(story => {
        store.add(story);
      });

      transaction.oncomplete = () => {
        console.log(`Saved ${stories.length} stories to IndexedDB`);
        resolve();
      };

      transaction.onerror = () => reject(transaction.error);
    });
  }

  async deleteStory(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Offline stories operations
  async saveOfflineStory(storyData) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([OFFLINE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(OFFLINE_STORE_NAME);
      
      const offlineStory = {
        ...storyData,
        status: 'pending',
        createdAt: new Date().toISOString(),
        attempts: 0
      };

      const request = store.add(offlineStory);

      request.onsuccess = () => {
        console.log('Story saved for offline sync:', offlineStory);
        resolve(request.result);
      };

      request.onerror = () => reject(request.error);
    });
  }

  async getOfflineStories() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([OFFLINE_STORE_NAME], 'readonly');
      const store = transaction.objectStore(OFFLINE_STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async deleteOfflineStory(localId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([OFFLINE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(OFFLINE_STORE_NAME);
      const request = store.delete(localId);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async updateOfflineStory(localId, updates) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([OFFLINE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(OFFLINE_STORE_NAME);
      
      const getRequest = store.get(localId);
      
      getRequest.onsuccess = () => {
        const story = getRequest.result;
        if (story) {
          const updatedStory = { ...story, ...updates };
          const putRequest = store.put(updatedStory);
          
          putRequest.onsuccess = () => resolve(updatedStory);
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          reject(new Error('Story not found'));
        }
      };
      
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  // Search and filter operations
  async searchStories(query) {
    const stories = await this.getAllStories();
    return stories.filter(story => 
      story.name?.toLowerCase().includes(query.toLowerCase()) ||
      story.description?.toLowerCase().includes(query.toLowerCase())
    );
  }

  async filterStoriesByLocation(hasLocation) {
    const stories = await this.getAllStories();
    if (hasLocation) {
      return stories.filter(story => story.lat && story.lon);
    }
    return stories.filter(story => !story.lat || !story.lon);
  }

  async sortStories(sortBy = 'createdAt', order = 'desc') {
    const stories = await this.getAllStories();
    return stories.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (sortBy === 'createdAt') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }

      if (order === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  }
}

// Export singleton instance
export const storyDB = new StoryDB();

// Sync manager untuk offline data
export class SyncManager {
  static async syncOfflineStories() {
    try {
      const offlineStories = await storyDB.getOfflineStories();
      const pendingStories = offlineStories.filter(story => story.status === 'pending');

      console.log(`Syncing ${pendingStories.length} offline stories...`);

      for (const story of pendingStories) {
        try {
          // Convert base64 image to blob for FormData
          const formData = new FormData();
          formData.append('description', story.description);
          
          if (story.lat && story.lon) {
            formData.append('lat', story.lat);
            formData.append('lon', story.lon);
          }

          if (story.photo) {
            const response = await fetch(story.photo);
            const blob = await response.blob();
            formData.append('photo', blob, 'offline-capture.jpg');
          }

          // Import API function
          const { addStory } = await import('./api.js');
          await addStory(formData);

          // Mark as synced
          await storyDB.deleteOfflineStory(story.localId);
          console.log(`Successfully synced story: ${story.description}`);

        } catch (error) {
          console.error(`Failed to sync story ${story.localId}:`, error);
          
          // Update attempt count
          await storyDB.updateOfflineStory(story.localId, {
            attempts: (story.attempts || 0) + 1,
            lastError: error.message
          });
        }
      }

      return {
        success: true,
        synced: pendingStories.length,
        failed: pendingStories.length - (await storyDB.getOfflineStories()).filter(s => s.status === 'pending').length
      };

    } catch (error) {
      console.error('Sync manager error:', error);
      return { success: false, error: error.message };
    }
  }

  static async checkConnectivityAndSync() {
    if (navigator.onLine) {
      return await this.syncOfflineStories();
    }
    return { success: false, message: 'Offline - cannot sync' };
  }
}