import './styles/main.css';
import './styles/components.css';
import './styles/responsive.css';
import './styles/transitions.css';
import './styles/critical.css';
import App from './App.js';
import { NotificationManager } from './utils/notifications.js';
import { storyDB, SyncManager } from './utils/db.js';

// PWA Installation
let deferredPrompt;
const installButton = document.createElement('button');
installButton.className = 'install-btn hidden';
installButton.innerHTML = '📱 Install App';
installButton.setAttribute('aria-label', 'Install Dinosaur Stories app');

// Global accessibility features
class AccessibilityManager {
  constructor() {
    this.init();
  }

  init() {
    this.setupKeyboardNavigation();
    this.setupFocusManagement();
    this.setupReducedMotion();
    this.setupPWAInstall();
  }

  setupKeyboardNavigation() {
    document.addEventListener('keydown', (e) => {
      // Skip to main content with Ctrl + 1
      if (e.ctrlKey && e.key === '1') {
        e.preventDefault();
        const mainContent = document.querySelector('main');
        if (mainContent) {
          mainContent.focus();
        }
      }

      // Focus on search with Ctrl + K
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('search-stories');
        if (searchInput) {
          searchInput.focus();
        }
      }

      // Toggle notifications with Ctrl + N
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        const notificationToggle = document.getElementById('notification-toggle');
        if (notificationToggle) {
          notificationToggle.click();
        }
      }
    });
  }

  setupFocusManagement() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === 1) {
              this.enhanceAccessibility(node);
            }
          });
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  enhanceAccessibility(element) {
    const images = element.querySelectorAll('img:not([alt])');
    images.forEach(img => {
      if (!img.hasAttribute('alt')) {
        img.setAttribute('alt', 'Story image');
      }
    });

    const buttons = element.querySelectorAll('button:not([aria-label])');
    buttons.forEach(button => {
      if (!button.textContent.trim() && !button.hasAttribute('aria-label')) {
        button.setAttribute('aria-label', 'Button');
      }
    });
  }

  setupReducedMotion() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    if (reducedMotion.matches) {
      document.documentElement.classList.add('reduced-motion');
    }

    reducedMotion.addEventListener('change', (e) => {
      if (e.matches) {
        document.documentElement.classList.add('reduced-motion');
      } else {
        document.documentElement.classList.remove('reduced-motion');
      }
    });
  }

  setupPWAInstall() {
    // Add install button to body
    document.body.appendChild(installButton);

    installButton.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        console.log('User accepted the install prompt');
        installButton.classList.add('hidden');
      } else {
        console.log('User dismissed the install prompt');
      }
      
      deferredPrompt = null;
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      installButton.classList.remove('hidden');
      
      // Announce for screen readers
      const announcement = document.createElement('div');
      announcement.className = 'sr-only';
      announcement.setAttribute('aria-live', 'polite');
      announcement.textContent = 'App installation available';
      document.body.appendChild(announcement);
      setTimeout(() => document.body.removeChild(announcement), 3000);
    });

    window.addEventListener('appinstalled', () => {
      console.log('PWA was installed');
      installButton.classList.add('hidden');
      deferredPrompt = null;
      
      // Show confirmation
      const announcement = document.createElement('div');
      announcement.className = 'sr-only';
      announcement.setAttribute('aria-live', 'assertive');
      announcement.textContent = 'Dinosaur Stories app installed successfully';
      document.body.appendChild(announcement);
      setTimeout(() => document.body.removeChild(announcement), 3000);
    });
  }
}

// Notification Toggle Component
function createNotificationToggle() {
  const toggle = document.createElement('div');
  toggle.className = 'notification-toggle-container';
  toggle.innerHTML = `
    <label class="toggle-label">
      <input type="checkbox" id="notification-toggle" class="toggle-input">
      <span class="toggle-slider"></span>
      <span class="toggle-text">Push Notifications</span>
    </label>
  `;
  return toggle;
}

// Initialize notifications
async function initializeNotifications() {
  try {
    const isSubscribed = await NotificationManager.checkSubscription();
    const toggle = document.getElementById('notification-toggle');
    
    if (toggle) {
      toggle.checked = isSubscribed;
      
      toggle.addEventListener('change', async (e) => {
        try {
          if (e.target.checked) {
            await NotificationManager.subscribeToPush();
            await NotificationManager.showLocalNotification(
              'Notifications Enabled',
              { body: 'You will now receive updates about new dinosaur stories!' }
            );
          } else {
            await NotificationManager.unsubscribeFromPush();
          }
        } catch (error) {
          console.error('Notification toggle error:', error);
          e.target.checked = !e.target.checked;
          alert('Failed to update notification settings: ' + error.message);
        }
      });
    }
  } catch (error) {
    console.error('Error initializing notifications:', error);
  }
}

// Offline Manager
class OfflineManager {
  static async init() {
    // Register service worker
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/src/sw.js');
        console.log('Service Worker registered:', registration);

        // Setup background sync
        if ('sync' in registration) {
          navigator.serviceWorker.addEventListener('message', (event) => {
            if (event.data && event.data.type === 'SYNC_OFFLINE_DATA') {
              console.log('Sync message:', event.data.message);
            }
          });
        }

      } catch (error) {
        console.error('Service Worker registration failed:', error);
      }
    }

    // Setup online/offline handlers
    window.addEventListener('online', () => {
      this.handleOnline();
    });

    window.addEventListener('offline', () => {
      this.handleOffline();
    });

    // Initial sync check
    if (navigator.onLine) {
      await SyncManager.checkConnectivityAndSync();
    }
  }

  static async handleOnline() {
    console.log('App is online');
    
    // Sync offline data
    const syncResult = await SyncManager.checkConnectivityAndSync();
    if (syncResult.success && syncResult.synced > 0) {
      await NotificationManager.showLocalNotification(
        'Stories Synced',
        { body: `${syncResult.synced} offline stories have been synced to the server.` }
      );
    }

    // Update UI
    document.documentElement.classList.remove('offline');
    document.documentElement.classList.add('online');
  }

  static handleOffline() {
    console.log('App is offline');
    
    // Update UI
    document.documentElement.classList.remove('online');
    document.documentElement.classList.add('offline');

    // Show offline notification
    NotificationManager.showLocalNotification(
      'You are offline',
      { body: 'Some features may be limited. Your data will sync when you are back online.' }
    );
  }
}

// Global error handler
window.addEventListener('error', function(e) {
  console.error('Global error:', e.error);
  
  const initialLoading = document.getElementById('initial-loading');
  if (initialLoading) {
    initialLoading.style.display = 'none';
  }
  
  const announcement = document.createElement('div');
  announcement.className = 'sr-only';
  announcement.setAttribute('aria-live', 'assertive');
  announcement.setAttribute('role', 'alert');
  announcement.textContent = 'An error occurred on the page';
  document.body.appendChild(announcement);
  
  setTimeout(() => {
    if (document.body.contains(announcement)) {
      document.body.removeChild(announcement);
    }
  }, 5000);
});

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
  // Initialize accessibility manager
  new AccessibilityManager();
  
  // Initialize offline manager
  await OfflineManager.init();
  
  // Initialize main app
  App();
  
  // Add notification toggle to header
  setTimeout(() => {
    const header = document.querySelector('.header');
    if (header) {
      const notificationToggle = createNotificationToggle();
      header.appendChild(notificationToggle);
      initializeNotifications();
    }
  }, 1000);
  
  // Add loaded class for transition
  setTimeout(() => {
    document.body.classList.add('app-loaded');
    
    const initialLoading = document.getElementById('initial-loading');
    if (initialLoading) {
      initialLoading.style.display = 'none';
    }
    
    const announcement = document.createElement('div');
    announcement.className = 'sr-only';
    announcement.setAttribute('aria-live', 'polite');
    announcement.textContent = 'Dinosaur Stories application loaded successfully';
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 3000);
  }, 100);
});

// Export for global access
window.AccessibilityManager = AccessibilityManager;
window.NotificationManager = NotificationManager;
window.OfflineManager = OfflineManager;