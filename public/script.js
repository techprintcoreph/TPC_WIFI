// PISO WiFi Vendo System - Frontend JavaScript

class PisoWifiVendo {
    constructor() {
        this.apiBase = '/api';
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupInputHandling();
    }

    bindEvents() {
        const connectBtn = document.getElementById('connectBtn');
        const retryBtn = document.getElementById('retryBtn');
        const accessCodeInput = document.getElementById('accessCode');

        connectBtn.addEventListener('click', () => this.handleConnect());
        retryBtn.addEventListener('click', () => this.handleRetry());
        
        accessCodeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleConnect();
            }
        });

        accessCodeInput.addEventListener('input', (e) => {
            // Convert to uppercase and remove non-alphanumeric characters
            e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        });
    }

    setupInputHandling() {
        const accessCodeInput = document.getElementById('accessCode');
        
        // Auto-focus on input
        accessCodeInput.focus();
        
        // Add visual feedback for input
        accessCodeInput.addEventListener('focus', () => {
            accessCodeInput.style.transform = 'scale(1.02)';
        });
        
        accessCodeInput.addEventListener('blur', () => {
            accessCodeInput.style.transform = 'scale(1)';
        });
    }

    async handleConnect() {
        const accessCode = document.getElementById('accessCode').value.trim();
        
        if (!accessCode) {
            this.showError('Please enter an access code');
            return;
        }

        if (accessCode.length !== 8) {
            this.showError('Access code must be 8 characters long');
            return;
        }

        this.showLoading(true);
        this.hideError();
        this.hideStatus();

        try {
            const deviceInfo = await this.getDeviceInfo();
            const response = await this.validateCode(accessCode, deviceInfo);
            
            if (response.success) {
                this.showSuccess(response);
                this.startCountdown(response.remaining_time);
            } else {
                this.showError(response.error || 'Connection failed');
            }
        } catch (error) {
            console.error('Connection error:', error);
            this.showError('Network error. Please check your connection and try again.');
        } finally {
            this.showLoading(false);
        }
    }

    async validateCode(code, deviceInfo) {
        const response = await fetch(`${this.apiBase}/validate-code`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                code: code,
                deviceMac: deviceInfo.mac,
                deviceName: deviceInfo.name
            })
        });

        return await response.json();
    }

    async getDeviceInfo() {
        // Generate a mock MAC address for demo purposes
        // In a real implementation, you would get this from the device
        const mockMac = this.generateMockMac();
        const deviceName = navigator.userAgent.includes('Mobile') ? 'Mobile Device' : 'Desktop Device';
        
        return {
            mac: mockMac,
            name: deviceName
        };
    }

    generateMockMac() {
        // Generate a random MAC address for demo
        const chars = '0123456789ABCDEF';
        let mac = '';
        for (let i = 0; i < 12; i++) {
            mac += chars.charAt(Math.floor(Math.random() * chars.length));
            if (i % 2 === 1 && i < 11) mac += ':';
        }
        return mac;
    }

    showSuccess(data) {
        const statusSection = document.getElementById('statusSection');
        const statusCode = document.getElementById('statusCode');
        const statusExpires = document.getElementById('statusExpires');
        const statusRemaining = document.getElementById('statusRemaining');
        const statusDevices = document.getElementById('statusDevices');

        statusCode.textContent = data.code || 'N/A';
        statusExpires.textContent = this.formatDateTime(data.expires_at);
        statusRemaining.textContent = this.formatTime(data.remaining_time);
        statusDevices.textContent = `${data.used_devices || 0}/2`;

        statusSection.style.display = 'block';
        statusSection.scrollIntoView({ behavior: 'smooth' });
    }

    showError(message) {
        const errorSection = document.getElementById('errorSection');
        const errorMessage = document.getElementById('errorMessage');
        
        errorMessage.textContent = message;
        errorSection.style.display = 'block';
        errorSection.scrollIntoView({ behavior: 'smooth' });
    }

    hideError() {
        const errorSection = document.getElementById('errorSection');
        errorSection.style.display = 'none';
    }

    hideStatus() {
        const statusSection = document.getElementById('statusSection');
        statusSection.style.display = 'none';
    }

    showLoading(show) {
        const loadingOverlay = document.getElementById('loadingOverlay');
        const connectBtn = document.getElementById('connectBtn');
        
        loadingOverlay.style.display = show ? 'flex' : 'none';
        connectBtn.disabled = show;
        
        if (show) {
            connectBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connecting...';
        } else {
            connectBtn.innerHTML = '<i class="fas fa-plug"></i> Connect';
        }
    }

    handleRetry() {
        this.hideError();
        this.hideStatus();
        document.getElementById('accessCode').focus();
    }

    startCountdown(remainingMinutes) {
        const statusRemaining = document.getElementById('statusRemaining');
        let minutes = remainingMinutes;
        
        const countdown = setInterval(() => {
            if (minutes <= 0) {
                clearInterval(countdown);
                statusRemaining.textContent = 'Expired';
                this.showError('Your access code has expired. Please get a new code.');
                return;
            }
            
            statusRemaining.textContent = this.formatTime(minutes);
            minutes--;
        }, 60000); // Update every minute
    }

    formatDateTime(dateString) {
        if (!dateString) return 'N/A';
        
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatTime(minutes) {
        if (!minutes || minutes < 0) return 'Expired';
        
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        
        if (hours > 0) {
            return `${hours}h ${mins}m`;
        } else {
            return `${mins}m`;
        }
    }

    // Utility method to check code status
    async checkCodeStatus(code) {
        try {
            const response = await fetch(`${this.apiBase}/code-status/${code}`);
            return await response.json();
        } catch (error) {
            console.error('Status check error:', error);
            return null;
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PisoWifiVendo();
});

// Add some visual effects
document.addEventListener('DOMContentLoaded', () => {
    // Add fade-in animation to main content
    const mainContent = document.querySelector('.main-content');
    mainContent.style.opacity = '0';
    mainContent.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        mainContent.style.transition = 'all 0.6s ease';
        mainContent.style.opacity = '1';
        mainContent.style.transform = 'translateY(0)';
    }, 100);

    // Add hover effects to info cards
    const infoCards = document.querySelectorAll('.info-card');
    infoCards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-5px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0) scale(1)';
        });
    });
});
