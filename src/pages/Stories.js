import Header from '../components/Header.js';
import Footer from '../components/Footer.js';
import StoryCard from '../components/StoryCard.js';
import MapComponent from '../components/MapComponent.js';
import { initMap } from '../components/MapComponent.js';
import { getStories } from '../utils/api.js';
import { isLoggedIn } from '../utils/auth.js';
import { storyDB } from '../utils/db.js';

export default function Stories() {
  const isAuthenticated = isLoggedIn();

  return `
    <header class="app-header" role="banner">
      ${Header()}
    </header>
    <main id="main-content" class="app-main" role="main">
      <section class="stories-page" aria-labelledby="stories-main-title">
        <div class="container">
          <header class="stories-header">
            <h1 id="stories-main-title" class="page-main-title">Dinosaur Stories Collection</h1>
            ${!isAuthenticated ? `
              <div class="auth-notice" role="note">
                <p>🔐 <strong>Viewing public stories only.</strong> <a href="#login" data-nav="login">Login</a> to see all stories and add your own discoveries!</p>
              </div>
            ` : `
              <div class="auth-notice success" role="note">
                <p>✅ <strong>You are logged in.</strong> You can view all stories and add your own discoveries!</p>
              </div>
            `}
            <p class="page-subtitle">Explore amazing dinosaur discoveries and stories from around the world.</p>
          </header>
          
          <div class="stories-controls-panel">
            <div class="search-controls">
              <label for="search-stories" class="sr-only">Search stories</label>
              <input 
                type="text" 
                id="search-stories" 
                placeholder="Search stories by title or description..." 
                aria-label="Search stories"
              />
              <button id="clear-search" class="btn-clear-search hidden" aria-label="Clear search">✕</button>
            </div>
            
            <div class="filter-controls">
              <label for="location-filter" class="filter-label">Filter by Location:</label>
              <select id="location-filter" aria-label="Filter stories by location">
                <option value="all">All Stories</option>
                <option value="with-location">With Location</option>
                <option value="without-location">Without Location</option>
              </select>
              
              <label for="sort-stories" class="filter-label">Sort by:</label>
              <select id="sort-stories" aria-label="Sort stories">
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="name">Name A-Z</option>
              </select>
            </div>

            <div class="offline-controls">
              <button id="sync-offline-btn" class="btn-sync" aria-label="Sync offline data">
                🔄 Sync Offline Data
              </button>
              <span id="offline-status" class="offline-status" aria-live="polite"></span>
            </div>
          </div>
          
          <div class="stories-layout">
            <section class="stories-list-section" aria-labelledby="stories-list-title">
              <header class="stories-list-header">
                <h2 id="stories-list-title" class="section-title">Stories List</h2>
                <div class="stories-stats">
                  <span id="stories-count" aria-live="polite">Loading stories...</span>
                  <span id="offline-indicator" class="offline-indicator hidden">📱 Offline Mode</span>
                </div>
              </header>
              <div id="stories-list" class="stories-list" role="list" aria-label="List of dinosaur stories">
                <div class="loading" aria-live="polite" aria-busy="true">
                  <div class="loading-spinner"></div>
                  <p>Loading stories...</p>
                </div>
              </div>
            </section>
            
            <section class="stories-map-section" aria-labelledby="stories-map-title">
              <h2 id="stories-map-title" class="section-title">Stories Map</h2>
              ${MapComponent('stories-map')}
            </section>
          </div>
        </div>
      </section>
    </main>
    <footer class="app-footer" role="contentinfo">
      ${Footer()}
    </footer>
  `;
}

// Initialize stories page dengan IndexedDB features
window.initStoriesPage = async function() {
  console.log('Initializing Stories page with IndexedDB...');
  
  const storiesList = document.getElementById('stories-list');
  const statsElement = document.getElementById('stories-count');
  const offlineIndicator = document.getElementById('offline-indicator');
  
  if (storiesList) {
    storiesList.innerHTML = `
      <div class="loading" aria-live="polite" aria-busy="true">
        <div class="loading-spinner"></div>
        <p>Loading stories...</p>
      </div>
    `;
  }
  
  if (statsElement) {
    statsElement.textContent = 'Loading stories...';
  }
  
  try {
    const stories = await getStories();
    
    // Check if we're in offline mode
    if (!navigator.onLine) {
      if (offlineIndicator) {
        offlineIndicator.classList.remove('hidden');
      }
    }
    
    displayStories(stories);
    initializeMapWithStories(stories);
    setupSearchFilter(stories);
    setupFilterControls(stories);
    setupSortControls(stories);
    setupSyncButton();
    updateStoriesStats(stories);
    
  } catch (error) {
    console.error('Error initializing stories page:', error);
    const storiesList = document.getElementById('stories-list');
    if (storiesList) {
      storiesList.innerHTML = `
        <div class="error" role="alert">
          <h2>Error Loading Stories</h2>
          <p>Failed to load stories: ${error.message}</p>
          <button onclick="window.initStoriesPage()" class="btn btn-primary">Retry</button>
        </div>
      `;
    }
    
    if (statsElement) {
      statsElement.textContent = 'Error loading stories';
    }
  }
};

function displayStories(stories) {
  const storiesList = document.getElementById('stories-list');
  
  if (!storiesList) {
    console.error('Stories list element not found');
    return;
  }
  
  if (!stories || stories.length === 0) {
    storiesList.innerHTML = `
      <div class="no-stories" role="status">
        <h3>No Stories Found</h3>
        <p>${isLoggedIn() ? 
          'No stories available. Be the first to share a dinosaur story!' : 
          'No public stories available. Login to see all stories and add your own!'
        }</p>
        ${!isLoggedIn() ? `
          <div class="auth-actions">
            <a href="#login" data-nav="login" class="btn btn-primary">Login</a>
            <a href="#register" data-nav="register" class="btn btn-secondary">Register</a>
          </div>
        ` : ''}
      </div>
    `;
    return;
  }

  storiesList.innerHTML = stories.map(story => StoryCard(story)).join('');
  
  // Add event listeners to detail buttons
  const detailButtons = storiesList.querySelectorAll('.btn-view-detail');
  detailButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      const storyId = e.target.closest('.btn-view-detail').dataset.id;
      if (storyId) {
        window.location.hash = `detail?id=${storyId}`;
      }
    });
    
    button.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        button.click();
      }
    });
  });
}

function initializeMapWithStories(stories) {
  console.log('Initializing stories map with', stories.length, 'stories');
  
  function attemptMapInit() {
    if (window.checkLeafletAvailability && window.checkLeafletAvailability()) {
      const map = initMap(stories, (storyId) => {
        window.location.hash = `detail?id=${storyId}`;
      }, 'stories-map');
      
      if (!map) {
        console.error('Failed to initialize stories map, retrying...');
        setTimeout(attemptMapInit, 500);
      } else {
        console.log('Stories map initialized successfully');
      }
    } else {
      setTimeout(attemptMapInit, 100);
    }
  }
  
  setTimeout(attemptMapInit, 100);
}

function setupSearchFilter(initialStories) {
  const searchInput = document.getElementById('search-stories');
  const clearButton = document.getElementById('clear-search');
  
  if (!searchInput) return;
  
  let currentStories = initialStories;
  
  searchInput.addEventListener('input', async (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    
    if (searchTerm === '') {
      displayStories(initialStories);
      updateStoriesStats(initialStories);
      clearButton.classList.add('hidden');
      return;
    }
    
    clearButton.classList.remove('hidden');
    
    try {
      // Use IndexedDB for searching when offline or for better performance
      const filteredStories = await storyDB.searchStories(searchTerm);
      currentStories = filteredStories;
      displayStories(filteredStories);
      updateStoriesStats(filteredStories);
    } catch (error) {
      // Fallback to client-side filtering
      const filteredStories = initialStories.filter(story => 
        (story.name && story.name.toLowerCase().includes(searchTerm)) ||
        (story.description && story.description.toLowerCase().includes(searchTerm))
      );
      
      currentStories = filteredStories;
      displayStories(filteredStories);
      updateStoriesStats(filteredStories);
    }
  });
  
  clearButton.addEventListener('click', () => {
    searchInput.value = '';
    displayStories(initialStories);
    updateStoriesStats(initialStories);
    clearButton.classList.add('hidden');
    searchInput.focus();
  });
}

function setupFilterControls(initialStories) {
  const locationFilter = document.getElementById('location-filter');
  
  if (!locationFilter) return;
  
  let currentStories = initialStories;
  
  locationFilter.addEventListener('change', async (e) => {
    const filterValue = e.target.value;
    
    try {
      let filteredStories;
      
      switch (filterValue) {
        case 'with-location':
          filteredStories = await storyDB.filterStoriesByLocation(true);
          break;
        case 'without-location':
          filteredStories = await storyDB.filterStoriesByLocation(false);
          break;
        default:
          filteredStories = initialStories;
      }
      
      currentStories = filteredStories;
      displayStories(filteredStories);
      updateStoriesStats(filteredStories);
      
    } catch (error) {
      // Fallback to client-side filtering
      let filteredStories;
      
      switch (filterValue) {
        case 'with-location':
          filteredStories = initialStories.filter(story => story.lat && story.lon);
          break;
        case 'without-location':
          filteredStories = initialStories.filter(story => !story.lat || !story.lon);
          break;
        default:
          filteredStories = initialStories;
      }
      
      currentStories = filteredStories;
      displayStories(filteredStories);
      updateStoriesStats(filteredStories);
    }
  });
}

function setupSortControls(initialStories) {
  const sortSelect = document.getElementById('sort-stories');
  
  if (!sortSelect) return;
  
  let currentStories = initialStories;
  
  sortSelect.addEventListener('change', async (e) => {
    const sortValue = e.target.value;
    
    try {
      let sortedStories;
      
      switch (sortValue) {
        case 'newest':
          sortedStories = await storyDB.sortStories('createdAt', 'desc');
          break;
        case 'oldest':
          sortedStories = await storyDB.sortStories('createdAt', 'asc');
          break;
        case 'name':
          sortedStories = await storyDB.sortStories('name', 'asc');
          break;
        default:
          sortedStories = initialStories;
      }
      
      currentStories = sortedStories;
      displayStories(sortedStories);
      updateStoriesStats(sortedStories);
      
    } catch (error) {
      // Fallback to client-side sorting
      let sortedStories = [...initialStories];
      
      switch (sortValue) {
        case 'newest':
          sortedStories.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          break;
        case 'oldest':
          sortedStories.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
          break;
        case 'name':
          sortedStories.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
          break;
      }
      
      currentStories = sortedStories;
      displayStories(sortedStories);
      updateStoriesStats(sortedStories);
    }
  });
}

function setupSyncButton() {
  const syncButton = document.getElementById('sync-offline-btn');
  const statusElement = document.getElementById('offline-status');
  
  if (!syncButton) return;
  
  syncButton.addEventListener('click', async () => {
    if (!navigator.onLine) {
      if (statusElement) {
        statusElement.textContent = 'Cannot sync while offline';
        statusElement.className = 'offline-status error';
      }
      return;
    }
    
    try {
      syncButton.disabled = true;
      syncButton.textContent = 'Syncing...';
      
      if (statusElement) {
        statusElement.textContent = 'Syncing offline data...';
        statusElement.className = 'offline-status syncing';
      }
      
      const { syncOfflineStories } = await import('../utils/api.js');
      const result = await syncOfflineStories();
      
      if (result.success) {
        if (statusElement) {
          statusElement.textContent = `Synced ${result.synced} stories successfully!`;
          statusElement.className = 'offline-status success';
        }
        
        // Reload stories to show updated list
        window.initStoriesPage();
        
      } else {
        throw new Error(result.error || 'Sync failed');
      }
      
    } catch (error) {
      console.error('Sync error:', error);
      if (statusElement) {
        statusElement.textContent = `Sync failed: ${error.message}`;
        statusElement.className = 'offline-status error';
      }
    } finally {
      syncButton.disabled = false;
      syncButton.textContent = '🔄 Sync Offline Data';
      
      // Clear status after 5 seconds
      setTimeout(() => {
        if (statusElement) {
          statusElement.textContent = '';
          statusElement.className = 'offline-status';
        }
      }, 5000);
    }
  });
}

function updateStoriesStats(stories) {
  const statsElement = document.getElementById('stories-count');
  if (statsElement) {
    if (!stories || stories.length === 0) {
      statsElement.textContent = 'No stories found';
    } else {
      const storyCount = stories.length;
      const withLocation = stories.filter(story => story.lat && story.lon).length;
      statsElement.textContent = `${storyCount} story${storyCount !== 1 ? 'ies' : ''} (${withLocation} with location)`;
    }
  }
}