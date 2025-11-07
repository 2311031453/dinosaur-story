//auth.js
const AUTH_TOKEN_KEY = 'story_app_token';
const USER_KEY = 'story_app_user';

export function getAuthToken() {
    return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function removeAuthToken() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

export function setUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getUser() {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
}

export function isLoggedIn() {
    return !!getAuthToken();
}

export function logout() {
    removeAuthToken();
    localStorage.removeItem(USER_KEY);
    window.location.hash = 'home';
}

// Auth header for API requests
export function getAuthHeader() {
    const token = getAuthToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

// Check if user needs to login
export function requireAuth() {
    if (!isLoggedIn()) {
        window.location.hash = 'login';
        return false;
    }
    return true;
}