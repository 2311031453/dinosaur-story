// AddStory.js - Fixed version
import Header from '../components/Header.js';
import Footer from '../components/Footer.js';
import MapComponent from '../components/MapComponent.js';
import CameraCapture from '../components/CameraCapture.js';
import { initMap } from '../components/MapComponent.js';
import { initCameraCapture } from '../components/CameraCapture.js';
import { addStory } from '../utils/api.js';
import { isLoggedIn } from '../utils/auth.js';
import { NotificationManager } from '../utils/notifications.js';

export default function AddStory() {
    if (!isLoggedIn()) {
        return `
            <header class="app-header" role="banner">
                ${Header()}
            </header>
            <main id="main-content" class="app-main" role="main">
                <section class="auth-required-page" aria-labelledby="auth-required-title">
                    <div class="container">
                        <div class="auth-required-message">
                            <h1 id="auth-required-title" class="page-main-title">Authentication Required</h1>
                            <p class="page-subtitle">You need to be logged in to add a new dinosaur story.</p>
                            <div class="auth-actions">
                                <a href="#login" data-nav="login" class="btn btn-primary">Login</a>
                                <a href="#register" data-nav="register" class="btn btn-secondary">Register</a>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
            <footer class="app-footer" role="contentinfo">
                ${Footer()}
            </footer>
        `;
    }

    return `
        <header class="app-header" role="banner">
            ${Header()}
        </header>
        <main id="main-content" class="app-main" role="main">
            <section class="add-story-page" aria-labelledby="add-story-main-title">
                <div class="container">
                    <header class="add-story-header">
                        <h1 id="add-story-main-title" class="page-main-title">Share Your Dinosaur Story</h1>
                        <p class="page-subtitle">Contribute your own dinosaur discovery or story to our collection.</p>
                        <div id="offline-notice" class="offline-notice hidden" role="alert" aria-live="polite">
                            <p>📱 <strong>Offline Mode:</strong> Your story will be saved locally and synced when you're back online.</p>
                        </div>
                    </header>
                    
                    <form id="add-story-form" class="story-form" enctype="multipart/form-data">
                        <section class="form-section" aria-labelledby="description-section-title">
                            <h2 id="description-section-title" class="section-title">Story Details</h2>
                            
                            <div class="form-group">
                                <label for="story-description" class="form-label">Description *</label>
                                <textarea 
                                    id="story-description" 
                                    name="description" 
                                    required 
                                    aria-required="true"
                                    aria-describedby="description-help"
                                    rows="4"
                                    placeholder="Describe your dinosaur discovery in detail"
                                    class="form-input"
                                ></textarea>
                                <small id="description-help" class="form-help">Describe your dinosaur discovery or story in detail (minimum 10 characters)</small>
                                <span class="error-message" id="description-error"></span>
                            </div>
                        </section>
                        
                        <section class="form-section" aria-labelledby="photo-section-title">
                            <h2 id="photo-section-title" class="section-title">Add Photo</h2>
                            
                            <div class="form-group">
                                <label for="story-photo" class="form-label">Upload Photo</label>
                                <input 
                                    type="file" 
                                    id="story-photo" 
                                    name="photo" 
                                    accept="image/*" 
                                    aria-describedby="photo-help"
                                    class="form-input"
                                />
                                <small id="photo-help" class="form-help">Upload a photo of your discovery (JPEG, PNG, GIF, max 1MB) - Optional if using camera</small>
                                <span class="error-message" id="photo-error"></span>
                            </div>
                            
                            <div class="camera-section">
                                <h3 id="camera-section-title" class="subsection-title">Or Capture from Camera</h3>
                                ${CameraCapture()}
                            </div>
                        </section>
                        
                        <section class="form-section" aria-labelledby="location-section-title">
                            <h2 id="location-section-title" class="section-title">Select Location</h2>
                            
                            <div class="form-group">
                                <label class="form-label">Click on the map to set location *</label>
                                <div class="map-instructions">
                                    <p class="map-status" id="map-status">Initializing map components...</p>
                                </div>
                                <div class="map-container small" id="add-story-map-container" style="min-height: 400px;">
                                    ${MapComponent('add-story-map')}
                                </div>
                                <div class="coordinates-display">
                                    <p><strong>Selected Coordinates:</strong></p>
                                    <div class="coordinates">
                                        <span>Latitude: <span id="selected-lat" class="coordinate-value">Not selected</span></span>
                                        <span>Longitude: <span id="selected-lon" class="coordinate-value">Not selected</span></span>
                                    </div>
                                </div>
                                <input type="hidden" id="story-lat" name="lat" />
                                <input type="hidden" id="story-lon" name="lon" />
                                <span class="error-message" id="location-error"></span>
                            </div>
                        </section>
                        
                        <section class="form-actions-section">
                            <h2 class="sr-only">Form Actions</h2>
                            <div class="form-actions">
                                <button type="submit" class="btn btn-primary" id="submit-story-btn">
                                    Submit Story
                                </button>
                                <button type="reset" class="btn btn-secondary">Reset Form</button>
                                <button type="button" id="refresh-map-btn" class="btn btn-tertiary">Refresh Map</button>
                                <button type="button" id="debug-map-btn" class="btn btn-debug">Debug Map</button>
                            </div>
                        </section>
                        
                        <div id="form-message" class="form-message hidden" role="alert"></div>
                    </form>
                </div>
            </section>
        </main>
        <footer class="app-footer" role="contentinfo">
            ${Footer()}
        </footer>
    `;
}

// Initialize add story page dengan perbaikan map
window.initAddStoryPage = function() {
    console.log('🚀 Initializing Add Story page...');
    
    if (!isLoggedIn()) {
        console.warn('❌ User not authenticated, redirecting to login');
        window.location.hash = 'login';
        return;
    }
    
    // Show offline notice if applicable
    if (!navigator.onLine) {
        const offlineNotice = document.getElementById('offline-notice');
        if (offlineNotice) {
            offlineNotice.classList.remove('hidden');
        }
    }
    
    initializeAddStoryComponents();
};

function initializeAddStoryComponents() {
    console.log('🔧 Initializing Add Story components...');
    
    // Update map status
    updateMapStatus('Starting map initialization...');
    
    // Initialize camera first dengan error handling yang lebih baik
    let cleanupCamera;
    try {
        cleanupCamera = initCameraCapture();
        console.log('✅ Camera capture initialized');
    } catch (error) {
        console.error('❌ Camera initialization failed:', error);
        // Tetap lanjutkan tanpa camera functionality
        cleanupCamera = null;
    }
    
    // Setup form validation
    setupFormValidation();
    
    // Initialize map dengan approach yang lebih robust
    initializeLocationMap();
    
    // Add refresh map button handler
    const refreshMapBtn = document.getElementById('refresh-map-btn');
    if (refreshMapBtn) {
        refreshMapBtn.addEventListener('click', () => {
            console.log('🔄 Manually refreshing map...');
            updateMapStatus('Refreshing map...');
            forceMapRefresh();
        });
    }
    
    // Add debug map button handler
    const debugMapBtn = document.getElementById('debug-map-btn');
    if (debugMapBtn) {
        debugMapBtn.addEventListener('click', () => {
            debugMapState();
        });
    }
    
    // Cleanup when leaving page
    window.addEventListener('hashchange', () => {
        console.log('🧹 Cleaning up Add Story page resources...');
        if (cleanupCamera && typeof cleanupCamera === 'function') {
            cleanupCamera();
        }
        
        const mapElement = document.getElementById('add-story-map');
        if (mapElement && mapElement._leaflet_map) {
            console.log('🗑️ Removing map instance on page change');
            mapElement._leaflet_map.remove();
            mapElement._leaflet_map = null;
        }
    });
}

function updateMapStatus(message) {
    const statusElement = document.getElementById('map-status');
    if (statusElement) {
        statusElement.textContent = message;
        console.log('🗺️ Map Status:', message);
    }
}

function initializeLocationMap() {
    console.log('🗺️ Initializing location map for Add Story...');
    updateMapStatus('Loading map library...');
    
    const initializeMapWithRetry = (attempt = 1, maxAttempts = 5) => {
        console.log(`📍 Map initialization attempt ${attempt} of ${maxAttempts}`);
        updateMapStatus(`Loading map... (Attempt ${attempt}/${maxAttempts})`);
        
        // Check Leaflet availability dengan approach yang lebih baik
        const checkLeaflet = () => {
            if (typeof L !== 'undefined' && typeof L.Map !== 'undefined') {
                console.log('✅ Leaflet is available');
                return true;
            }
            return false;
        };
        
        if (!checkLeaflet()) {
            console.warn('❌ Leaflet not available, waiting...');
            if (attempt < maxAttempts) {
                setTimeout(() => initializeMapWithRetry(attempt + 1, maxAttempts), 500);
                return;
            } else {
                console.error('❌ Failed to load Leaflet after maximum attempts');
                updateMapStatus('Map library failed to load. Please refresh the page.');
                showMapError('add-story-map', 'Map library failed to load. Please refresh the page.');
                return;
            }
        }
        
        // Initialize map dengan Promise
        initMap([], null, 'add-story-map')
            .then(map => {
                if (map) {
                    console.log('✅ Add Story map initialized successfully');
                    updateMapStatus('Map ready - click to select location');
                    
                    // Force multiple resizes untuk memastikan map render properly
                    setTimeout(() => {
                        if (map && typeof map.invalidateSize === 'function') {
                            map.invalidateSize(true);
                            console.log('🔄 First map resize completed');
                        }
                    }, 100);
                    
                    setTimeout(() => {
                        if (map && typeof map.invalidateSize === 'function') {
                            map.invalidateSize(true);
                            console.log('🔄 Second map resize completed');
                        }
                    }, 500);
                    
                    setTimeout(() => {
                        if (map && typeof map.invalidateSize === 'function') {
                            map.invalidateSize(true);
                            console.log('🔄 Final map resize completed');
                        }
                    }, 1000);
                    
                } else {
                    console.error('❌ Map initialization returned null');
                    updateMapStatus('Map failed to load. Click Refresh Map to try again.');
                }
            })
            .catch(error => {
                console.error('❌ Error during map initialization:', error);
                updateMapStatus('Map loading error. Click Refresh Map to try again.');
                showMapError('add-story-map', `Map error: ${error.message}`);
            });
    };
    
    // Start the initialization process dengan delay untuk memastikan DOM ready
    setTimeout(() => {
        initializeMapWithRetry();
    }, 300);
}

function forceMapRefresh() {
    const mapElement = document.getElementById('add-story-map');
    if (mapElement && mapElement._leaflet_map) {
        console.log('🗑️ Removing existing map instance');
        mapElement._leaflet_map.remove();
        mapElement._leaflet_map = null;
    }
    
    // Clear container
    if (mapElement) {
        mapElement.innerHTML = '<div class="map-loading">Refreshing map...</div>';
    }
    
    // Reinitialize map
    initializeLocationMap();
}

function debugMapState() {
    const mapElement = document.getElementById('add-story-map');
    console.log('🐛 Map Debug Info:');
    console.log('Map Element:', mapElement);
    console.log('Map Element Visible:', mapElement ? isElementVisible(mapElement) : 'No element');
    console.log('Leaflet Available:', typeof L !== 'undefined');
    console.log('L.Map Available:', typeof L !== 'undefined' && typeof L.Map !== 'undefined');
    console.log('Map Instance:', mapElement ? mapElement._leaflet_map : 'No element');
    
    if (mapElement && mapElement._leaflet_map) {
        const map = mapElement._leaflet_map;
        console.log('Map Center:', map.getCenter());
        console.log('Map Zoom:', map.getZoom());
        console.log('Map Size:', map.getSize());
    }
    
    // Update status dengan debug info
    updateMapStatus(`Debug: Leaflet=${typeof L !== 'undefined'}, Map=${mapElement && mapElement._leaflet_map ? 'Loaded' : 'Not Loaded'}`);
}

function isElementVisible(element) {
    if (!element) return false;
    
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    
    return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        style.opacity !== '0' &&
        rect.width > 0 &&
        rect.height > 0
    );
}

function showMapError(containerId, message) {
    const mapElement = document.getElementById(containerId);
    if (mapElement) {
        mapElement.innerHTML = `
            <div class="map-error" role="alert">
                <p>${message}</p>
                <button onclick="window.retryAddStoryMap()" class="btn btn-primary" aria-label="Retry loading map">
                    Retry Map
                </button>
            </div>
        `;
    }
}

// Global retry function for Add Story map
window.retryAddStoryMap = function() {
    console.log('🔄 Retrying Add Story map initialization...');
    forceMapRefresh();
};

// Setup form validation
function setupFormValidation() {
    const form = document.getElementById('add-story-form');
    
    if (!form) {
        console.error('❌ Form not found');
        return;
    }
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (validateForm()) {
            await submitForm();
        }
    });
    
    const inputs = form.querySelectorAll('input, textarea');
    inputs.forEach(input => {
        input.addEventListener('blur', validateField);
        input.addEventListener('input', clearFieldError);
    });
    
    form.addEventListener('reset', () => {
        const errorElements = form.querySelectorAll('.error-message');
        errorElements.forEach(error => {
            error.textContent = '';
        });
        
        const latElement = document.getElementById('selected-lat');
        const lonElement = document.getElementById('selected-lon');
        const latHidden = document.getElementById('story-lat');
        const lonHidden = document.getElementById('story-lon');
        
        if (latElement && lonElement) {
            latElement.textContent = 'Not selected';
            lonElement.textContent = 'Not selected';
            latElement.classList.remove('coordinate-selected');
            lonElement.classList.remove('coordinate-selected');
        }
        if (latHidden && lonHidden) {
            latHidden.value = '';
            lonHidden.value = '';
        }
        
        const preview = document.getElementById('camera-preview');
        const capturedImage = document.getElementById('captured-image');
        if (preview) preview.classList.add('hidden');
        if (capturedImage) {
            capturedImage.src = '';
            delete capturedImage.dataset.imageData;
        }
        
        const formMessage = document.getElementById('form-message');
        if (formMessage) {
            formMessage.classList.add('hidden');
        }
    });
}

function validateForm() {
    let isValid = true;
    
    const descInput = document.getElementById('story-description');
    const description = descInput ? descInput.value.trim() : '';
    if (!description) {
        showError('description-error', 'Description is required');
        isValid = false;
    } else if (description.length < 10) {
        showError('description-error', 'Description must be at least 10 characters long');
        isValid = false;
    }
    
    const photoFile = document.getElementById('story-photo')?.files[0];
    const capturedImageData = document.getElementById('captured-image')?.dataset.imageData;
    
    if (!photoFile && !capturedImageData) {
        showError('photo-error', 'Please upload a photo or capture one with your camera');
        isValid = false;
    } else if (photoFile) {
        const photoError = validateImageFile(photoFile);
        if (photoError) {
            showError('photo-error', photoError);
            isValid = false;
        }
    }
    
    const latElement = document.getElementById('selected-lat');
    const lonElement = document.getElementById('selected-lon');
    const lat = latElement ? latElement.textContent : '';
    const lon = lonElement ? lonElement.textContent : '';
    
    if (lat === 'Not selected' || lon === 'Not selected') {
        showError('location-error', 'Please select a location on the map');
        isValid = false;
    }
    
    return isValid;
}

function validateField(e) {
    const field = e.target;
    const errorId = `${field.name}-error`;
    
    if (field.required && !field.value.trim()) {
        showError(errorId, 'This field is required');
    } else if (field.name === 'description' && field.value.trim().length < 10) {
        showError(errorId, 'Description must be at least 10 characters long');
    }
}

function validateImageFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    const maxSize = 1 * 1024 * 1024;
    
    if (!validTypes.includes(file.type)) {
        return 'Please select a valid image file (JPEG, PNG, GIF)';
    }
    
    if (file.size > maxSize) {
        return 'Image size must be less than 1MB';
    }
    
    return null;
}

function clearFieldError(e) {
    const field = e.target;
    const errorId = `${field.name}-error`;
    clearError(errorId);
}

function showError(errorId, message) {
    const errorElement = document.getElementById(errorId);
    if (errorElement) {
        errorElement.textContent = message;
    }
}

function clearError(errorId) {
    const errorElement = document.getElementById(errorId);
    if (errorElement) {
        errorElement.textContent = '';
    }
}

async function submitForm() {
    const form = document.getElementById('add-story-form');
    const formMessage = document.getElementById('form-message');
    const submitBtn = document.getElementById('submit-story-btn');
    
    if (!form || !submitBtn) {
        console.error('❌ Form or submit button not found');
        return;
    }
    
    const formData = new FormData();
    
    formData.append('description', document.getElementById('story-description').value.trim());
    
    const lat = document.getElementById('selected-lat').textContent;
    const lon = document.getElementById('selected-lon').textContent;
    
    if (lat !== 'Not selected' && lon !== 'Not selected') {
        formData.append('lat', parseFloat(lat));
        formData.append('lon', parseFloat(lon));
    }
    
    const photoFile = document.getElementById('story-photo').files[0];
    const capturedImageData = document.getElementById('captured-image')?.dataset.imageData;
    
    if (capturedImageData) {
        try {
            const response = await fetch(capturedImageData);
            const blob = await response.blob();
            formData.append('photo', blob, 'camera-capture.jpg');
        } catch (error) {
            console.error('❌ Error converting camera capture:', error);
            showFormMessage('error', 'Failed to process camera photo. Please try again.');
            return;
        }
    } else if (photoFile) {
        formData.append('photo', photoFile);
    }
    
    console.log('📤 Submitting FormData with following entries:');
    for (let [key, value] of formData.entries()) {
        console.log(key, value);
    }
    
    try {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
        
        const result = await addStory(formData);
        
        showFormMessage('success', 'Story submitted successfully! Redirecting...');
        
        // Send push notification
        try {
            await NotificationManager.showLocalNotification(
                'Story Published!',
                { 
                    body: 'Your dinosaur story has been shared with the community.',
                    tag: 'story-published'
                }
            );
        } catch (notifError) {
            console.warn('Failed to show notification:', notifError);
        }
        
        form.reset();
        
        document.getElementById('selected-lat').textContent = 'Not selected';
        document.getElementById('selected-lon').textContent = 'Not selected';
        document.getElementById('story-lat').value = '';
        document.getElementById('story-lon').value = '';
        
        const preview = document.getElementById('camera-preview');
        const capturedImage = document.getElementById('captured-image');
        if (preview) preview.classList.add('hidden');
        if (capturedImage) {
            capturedImage.src = '';
            delete capturedImage.dataset.imageData;
        }
        
        setTimeout(() => {
            window.location.hash = 'stories';
        }, 2000);
        
    } catch (error) {
        console.error('❌ Error submitting story:', error);
        
        if (error.message === 'OFFLINE_SAVED') {
            // Story saved offline successfully
            showFormMessage('success', 
                'Story saved offline! It will be automatically synced when you are back online. ' +
                'You can continue adding stories while offline.'
            );
            
            form.reset();
            
            document.getElementById('selected-lat').textContent = 'Not selected';
            document.getElementById('selected-lon').textContent = 'Not selected';
            document.getElementById('story-lat').value = '';
            document.getElementById('story-lon').value = '';
            
            const preview = document.getElementById('camera-preview');
            const capturedImage = document.getElementById('captured-image');
            if (preview) preview.classList.add('hidden');
            if (capturedImage) {
                capturedImage.src = '';
                delete capturedImage.dataset.imageData;
            }
            
            // Show offline notification
            await NotificationManager.showLocalNotification(
                'Story Saved Offline',
                { 
                    body: 'Your story has been saved and will sync when online.',
                    tag: 'story-offline'
                }
            );
            
        } else {
            const errorMessage = error.message || 'Failed to submit story. Please try again.';
            showFormMessage('error', errorMessage);
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Story';
    }
}

function showFormMessage(type, message) {
    const formMessage = document.getElementById('form-message');
    if (formMessage) {
        formMessage.textContent = message;
        formMessage.className = `form-message ${type}`;
        formMessage.classList.remove('hidden');
        
        formMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        
        if (type === 'success') {
            setTimeout(() => {
                formMessage.classList.add('hidden');
            }, 5000);
        }
    }
}