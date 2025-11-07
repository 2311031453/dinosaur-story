// Push Notification Manager
export class NotificationManager {
    static VAPID_PUBLIC_KEY = 'BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk';
  
    static async requestPermission() {
      if (!('Notification' in window)) {
        throw new Error('This browser does not support notifications');
      }
  
      if (!('serviceWorker' in navigator)) {
        throw new Error('This browser does not support service workers');
      }
  
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
  
    static async subscribeToPush() {
      try {
        const permissionGranted = await this.requestPermission();
        if (!permissionGranted) {
          throw new Error('Notification permission denied');
        }
  
        const registration = await navigator.serviceWorker.ready;
        
        let subscription = await registration.pushManager.getSubscription();
        
        if (subscription) {
          console.log('User is already subscribed:', subscription);
          return subscription;
        }
  
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.urlBase64ToUint8Array(this.VAPID_PUBLIC_KEY)
        });
  
        console.log('User subscribed:', subscription);
        
        // Save subscription to localStorage
        localStorage.setItem('pushSubscription', JSON.stringify(subscription));
        
        return subscription;
      } catch (error) {
        console.error('Error subscribing to push:', error);
        throw error;
      }
    }
  
    static async unsubscribeFromPush() {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        
        if (subscription) {
          await subscription.unsubscribe();
          localStorage.removeItem('pushSubscription');
          console.log('User unsubscribed from push notifications');
          return true;
        }
        
        return false;
      } catch (error) {
        console.error('Error unsubscribing from push:', error);
        throw error;
      }
    }
  
    static async checkSubscription() {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        return !!subscription;
      } catch (error) {
        console.error('Error checking subscription:', error);
        return false;
      }
    }
  
    static urlBase64ToUint8Array(base64String) {
      const padding = '='.repeat((4 - base64String.length % 4) % 4);
      const base64 = (base64String + padding)
        .replace(/\-/g, '+')
        .replace(/_/g, '/');
  
      const rawData = window.atob(base64);
      const outputArray = new Uint8Array(rawData.length);
  
      for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
      }
      return outputArray;
    }
  
    static async showLocalNotification(title, options = {}) {
      if (!('Notification' in window)) {
        return false;
      }
  
      if (Notification.permission !== 'granted') {
        return false;
      }
  
      const registration = await navigator.serviceWorker.ready;
      
      await registration.showNotification(title, {
        icon: '/src/assets/icon-192x192.png',
        badge: '/src/assets/badge-72x72.png',
        ...options
      });
  
      return true;
    }
  }