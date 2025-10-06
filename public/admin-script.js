// PISO WiFi Vendo System - Admin Panel JavaScript

class AdminPanel {
    constructor() {
        this.apiBase = '/api';
        this.codes = [];
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadDashboard();
        this.startAutoRefresh();
    }

    bindEvents() {
        // Generate code button
        document.getElementById('generateBtn').addEventListener('click', () => this.generateCode());
        
        // Refresh button
        document.getElementById('refreshBtn').addEventListener('click', () => this.loadDashboard());
        
        // Copy code button
        document.getElementById('copyCodeBtn').addEventListener('click', () => this.copyCode());
        
        // Search functionality
        document.getElementById('searchCodes').addEventListener('input', (e) => this.filterCodes(e.target.value));
        
        // Status filter
        document.getElementById('statusFilter').addEventListener('change', (e) => this.filterByStatus(e.target.value));
        
        // Modal close
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        
        // Close modal on outside click
        document.getElementById('codeModal').addEventListener('click', (e) => {
            if (e.target.id === 'codeModal') {
                this.closeModal();
            }
        });
    }

    async loadDashboard() {
        this.showLoading(true);
        
        try {
            await Promise.all([
                this.loadStats(),
                this.loadRecentCodes()
            ]);
        } catch (error) {
            console.error('Dashboard loading error:', error);
            this.showNotification('Failed to load dashboard data', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async loadStats() {
        try {
            const response = await fetch(`${this.apiBase}/admin/stats`);
            const stats = await response.json();
            
            document.getElementById('totalCodes').textContent = stats.total_codes;
            document.getElementById('activeCodes').textContent = stats.active_codes;
            document.getElementById('totalDevices').textContent = stats.total_devices;
            document.getElementById('todayCodes').textContent = stats.today_codes;
        } catch (error) {
            console.error('Stats loading error:', error);
        }
    }

    async loadRecentCodes() {
        try {
            const response = await fetch(`${this.apiBase}/admin/recent-codes`);
            this.codes = await response.json();
            this.renderCodesTable();
        } catch (error) {
            console.error('Codes loading error:', error);
        }
    }

    renderCodesTable() {
        const tbody = document.getElementById('codesTableBody');
        tbody.innerHTML = '';

        if (this.codes.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #9ca3af;">No codes found</td></tr>';
            return;
        }

        this.codes.forEach(code => {
            const row = document.createElement('tr');
            
            const isExpired = new Date(code.expires_at) < new Date();
            const statusClass = isExpired ? 'status-expired' : 'status-active';
            const statusText = isExpired ? 'Expired' : 'Active';
            
            row.innerHTML = `
                <td style="font-weight: bold; color: #dc2626;">${code.code}</td>
                <td>${this.formatDateTime(code.created_at)}</td>
                <td>${this.formatDateTime(code.expires_at)}</td>
                <td>${code.used_devices || 0}/${code.max_devices}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="action-btn view" onclick="adminPanel.viewCodeDetails('${code.code}')">
                        <i class="fas fa-eye"></i> View
                    </button>
                </td>
            `;
            
            tbody.appendChild(row);
        });
    }

    async generateCode() {
        const adminToken = document.getElementById('adminToken').value.trim();
        
        if (!adminToken) {
            this.showNotification('Please enter admin token', 'error');
            return;
        }

        this.showLoading(true);
        
        try {
            const response = await fetch(`${this.apiBase}/generate-code`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ adminToken })
            });

            const result = await response.json();
            
            if (result.success) {
                this.showGeneratedCode(result);
                this.showNotification('Code generated successfully!', 'success');
                // Refresh the dashboard
                setTimeout(() => this.loadDashboard(), 1000);
            } else {
                this.showNotification(result.error || 'Failed to generate code', 'error');
            }
        } catch (error) {
            console.error('Code generation error:', error);
            this.showNotification('Network error. Please try again.', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    showGeneratedCode(result) {
        const generatedCodeDiv = document.getElementById('generatedCode');
        const codeValue = document.getElementById('codeValue');
        const codeExpires = document.getElementById('codeExpires');
        
        codeValue.textContent = result.code;
        codeExpires.textContent = this.formatDateTime(result.expires_at);
        
        generatedCodeDiv.style.display = 'block';
        generatedCodeDiv.scrollIntoView({ behavior: 'smooth' });
    }

    async copyCode() {
        const codeValue = document.getElementById('codeValue').textContent;
        
        try {
            await navigator.clipboard.writeText(codeValue);
            this.showNotification('Code copied to clipboard!', 'success');
        } catch (error) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = codeValue;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showNotification('Code copied to clipboard!', 'success');
        }
    }

    async viewCodeDetails(code) {
        try {
            const response = await fetch(`${this.apiBase}/code-status/${code}`);
            const details = await response.json();
            
            if (details.error) {
                this.showNotification(details.error, 'error');
                return;
            }
            
            this.showCodeModal(details);
        } catch (error) {
            console.error('Code details error:', error);
            this.showNotification('Failed to load code details', 'error');
        }
    }

    showCodeModal(details) {
        const modal = document.getElementById('codeModal');
        const modalBody = document.getElementById('modalBody');
        
        const isExpired = new Date(details.expires_at) < new Date();
        const statusClass = isExpired ? 'status-expired' : 'status-active';
        const statusText = isExpired ? 'Expired' : 'Active';
        
        modalBody.innerHTML = `
            <div class="code-details">
                <div class="detail-section">
                    <h4>Code Information</h4>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <span class="detail-label">Code:</span>
                            <span class="detail-value code-value">${details.code}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Status:</span>
                            <span class="status-badge ${statusClass}">${statusText}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Created:</span>
                            <span class="detail-value">${this.formatDateTime(details.created_at)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Expires:</span>
                            <span class="detail-value">${this.formatDateTime(details.expires_at)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Max Devices:</span>
                            <span class="detail-value">${details.max_devices}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Used Devices:</span>
                            <span class="detail-value">${details.used_devices}</span>
                        </div>
                    </div>
                </div>
                
                ${details.devices && details.devices.length > 0 ? `
                <div class="detail-section">
                    <h4>Connected Devices</h4>
                    <div class="devices-list">
                        ${details.devices.map(device => `
                            <div class="device-item">
                                <div class="device-info">
                                    <strong>${device.device_name || 'Unknown Device'}</strong>
                                    <span class="device-mac">${device.device_mac}</span>
                                </div>
                                <div class="device-time">
                                    Connected: ${this.formatDateTime(device.connected_at)}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}
            </div>
        `;
        
        modal.style.display = 'flex';
    }

    closeModal() {
        document.getElementById('codeModal').style.display = 'none';
    }

    filterCodes(searchTerm) {
        const filteredCodes = this.codes.filter(code => 
            code.code.toLowerCase().includes(searchTerm.toLowerCase())
        );
        this.renderFilteredCodes(filteredCodes);
    }

    filterByStatus(status) {
        let filteredCodes = this.codes;
        
        if (status === 'active') {
            filteredCodes = this.codes.filter(code => new Date(code.expires_at) > new Date());
        } else if (status === 'expired') {
            filteredCodes = this.codes.filter(code => new Date(code.expires_at) <= new Date());
        }
        
        this.renderFilteredCodes(filteredCodes);
    }

    renderFilteredCodes(codes) {
        const tbody = document.getElementById('codesTableBody');
        tbody.innerHTML = '';

        if (codes.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #9ca3af;">No codes found</td></tr>';
            return;
        }

        codes.forEach(code => {
            const row = document.createElement('tr');
            
            const isExpired = new Date(code.expires_at) < new Date();
            const statusClass = isExpired ? 'status-expired' : 'status-active';
            const statusText = isExpired ? 'Expired' : 'Active';
            
            row.innerHTML = `
                <td style="font-weight: bold; color: #dc2626;">${code.code}</td>
                <td>${this.formatDateTime(code.created_at)}</td>
                <td>${this.formatDateTime(code.expires_at)}</td>
                <td>${code.used_devices || 0}/${code.max_devices}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="action-btn view" onclick="adminPanel.viewCodeDetails('${code.code}')">
                        <i class="fas fa-eye"></i> View
                    </button>
                </td>
            `;
            
            tbody.appendChild(row);
        });
    }

    startAutoRefresh() {
        // Refresh dashboard every 30 seconds
        setInterval(() => {
            this.loadDashboard();
        }, 30000);
    }

    showLoading(show) {
        const loadingOverlay = document.getElementById('loadingOverlay');
        const generateBtn = document.getElementById('generateBtn');
        
        loadingOverlay.style.display = show ? 'flex' : 'none';
        generateBtn.disabled = show;
        
        if (show) {
            generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';
        } else {
            generateBtn.innerHTML = '<i class="fas fa-plus-circle"></i> Generate Code';
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
            z-index: 1001;
            display: flex;
            align-items: center;
            gap: 10px;
            font-weight: 600;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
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
}

// Initialize admin panel when DOM is loaded
let adminPanel;
document.addEventListener('DOMContentLoaded', () => {
    adminPanel = new AdminPanel();
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .code-details {
        display: flex;
        flex-direction: column;
        gap: 25px;
    }
    
    .detail-section h4 {
        color: #dc2626;
        margin-bottom: 15px;
        font-size: 1.1rem;
    }
    
    .detail-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 15px;
    }
    
    .detail-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px;
        background: rgba(0, 0, 0, 0.2);
        border-radius: 6px;
        border: 1px solid rgba(220, 38, 38, 0.2);
    }
    
    .detail-label {
        font-weight: 600;
        color: #d1d5db;
    }
    
    .detail-value {
        color: #ffffff;
        font-weight: bold;
    }
    
    .detail-value.code-value {
        color: #dc2626;
        font-size: 1.1rem;
        letter-spacing: 1px;
    }
    
    .devices-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }
    
    .device-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px;
        background: rgba(0, 0, 0, 0.2);
        border-radius: 6px;
        border: 1px solid rgba(220, 38, 38, 0.2);
    }
    
    .device-info {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }
    
    .device-mac {
        font-size: 0.9rem;
        color: #9ca3af;
        font-family: 'Courier New', monospace;
    }
    
    .device-time {
        font-size: 0.9rem;
        color: #9ca3af;
    }
`;
document.head.appendChild(style);
