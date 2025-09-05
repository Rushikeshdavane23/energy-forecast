document.addEventListener('DOMContentLoaded', function() {
    console.log("Dashboard JavaScript loaded");
    
    // Get DOM elements
    const consumptionChartCtx = document.getElementById('consumption-chart')?.getContext('2d');
    const forecastChartCtx = document.getElementById('forecast-chart')?.getContext('2d');
    const peakHoursChartCtx = document.getElementById('peak-hours-chart')?.getContext('2d');
    const generateDataBtn = document.getElementById('generate-data');
    const peakHoursList = document.getElementById('peak-hours-list');
    const currentConsumptionEl = document.getElementById('current-consumption');
    const todayPeakEl = document.getElementById('today-peak');
    const forecastPeakEl = document.getElementById('forecast-peak');
    const peakHourEl = document.getElementById('peak-hour');
    
    let consumptionChart, forecastChart, peakHoursChart;
    
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.error("Chart.js is not loaded");
        displayError("Chart library not loaded. Please refresh the page.");
        return;
    }
    
    // Check if canvas elements exist
    if (!consumptionChartCtx || !forecastChartCtx || !peakHoursChartCtx) {
        console.error("Canvas elements not found");
        return;
    }
    
    // Format time for display
    function formatTime(dateString) {
        return new Date(dateString).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    }
    
    function formatHour(hour) {
        return hour + ":00";
    }
    
    // Display error message
    function displayError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        document.querySelector('.dashboard-header').after(errorDiv);
    }
    
    // Generate sample data for demonstration
    function generateSampleData() {
        console.log("Generating sample data for demonstration");
        
        // Generate sample consumption data
        const consumptionData = [];
        const now = new Date();
        
        for (let i = 47; i >= 0; i--) {
            const timestamp = new Date(now - i * 60 * 60 * 1000);
            const hour = timestamp.getHours();
            
            // Create consumption pattern (higher during day, lower at night)
            let consumption;
            if (hour >= 6 && hour <= 9) {  // Morning peak
                consumption = (3.5 + Math.random() * 1.5).toFixed(2);
            } else if (hour >= 17 && hour <= 21) {  // Evening peak
                consumption = (4.0 + Math.random() * 1.5).toFixed(2);
            } else {  // Off-peak
                consumption = (1.0 + Math.random() * 2.0).toFixed(2);
            }
            
            consumptionData.push({
                timestamp: timestamp.toISOString(),
                consumption: parseFloat(consumption)
            });
        }
        
        // Generate sample peak hours data
        const peakHoursData = [];
        for (let hour = 0; hour < 24; hour++) {
            let avgConsumption;
            if (hour >= 6 && hour <= 9) {  // Morning peak
                avgConsumption = (3.8 + Math.random() * 1.0).toFixed(2);
            } else if (hour >= 17 && hour <= 21) {  // Evening peak
                avgConsumption = (4.3 + Math.random() * 1.0).toFixed(2);
            } else {  // Off-peak
                avgConsumption = (1.5 + Math.random() * 1.0).toFixed(2);
            }
            
            peakHoursData.push({
                hour: hour,
                avg_consumption: parseFloat(avgConsumption)
            });
        }
        
        // Sort by consumption (highest first)
        peakHoursData.sort((a, b) => b.avg_consumption - a.avg_consumption);
        
        // Generate sample forecast data
        const forecastData = [];
        for (let i = 1; i <= 24; i++) {
            const forecastTime = new Date(now.getTime() + i * 60 * 60 * 1000);
            const hour = forecastTime.getHours();
            
            let forecastConsumption;
            if (hour >= 6 && hour <= 9) {  // Morning peak
                forecastConsumption = (3.7 + Math.random() * 1.3).toFixed(2);
            } else if (hour >= 17 && hour <= 21) {  // Evening peak
                forecastConsumption = (4.2 + Math.random() * 1.3).toFixed(2);
            } else {  // Off-peak
                forecastConsumption = (1.3 + Math.random() * 1.4).toFixed(2);
            }
            
            forecastData.push({
                timestamp: forecastTime.toISOString(),
                consumption: parseFloat(forecastConsumption)
            });
        }
        
        // Generate sample stats
        const statsData = {
            today: {
                avg: (2.8 + Math.random() * 1.5).toFixed(2),
                max: (4.5 + Math.random() * 1.0).toFixed(2),
                min: (1.0 + Math.random() * 0.5).toFixed(2)
            },
            yesterday: {
                avg: (2.7 + Math.random() * 1.4).toFixed(2),
                max: (4.4 + Math.random() * 0.9).toFixed(2),
                min: (0.9 + Math.random() * 0.6).toFixed(2)
            },
            week_comparison: {
                this_week: (2.9 + Math.random() * 1.3).toFixed(2),
                last_week: (2.8 + Math.random() * 1.2).toFixed(2)
            }
        };
        
        // Update the dashboard with sample data
        updateCharts(consumptionData, peakHoursData, forecastData);
        updateStats(consumptionData, peakHoursData, forecastData, statsData);
        updatePeakHoursList(peakHoursData);
        
        // Show success message
        showNotification("Sample data loaded successfully!", "success");
    }
    
    // Show notification
    function showNotification(message, type = "info") {
        // Remove any existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());
        
        // Create new notification
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add styles
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.padding = '10px 20px';
        notification.style.borderRadius = '4px';
        notification.style.color = 'white';
        notification.style.zIndex = '1000';
        notification.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
        
        if (type === "success") {
            notification.style.background = 'var(--success)';
        } else if (type === "error") {
            notification.style.background = 'var(--danger)';
        } else {
            notification.style.background = 'var(--secondary)';
        }
        
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transition = 'opacity 0.5s';
            setTimeout(() => notification.remove(), 500);
        }, 3000);
    }
    
    // Update charts with data
    function updateCharts(consumptionData, peakHoursData, forecastData) {
        // Update consumption chart
        if (consumptionChart) consumptionChart.destroy();
        consumptionChart = new Chart(consumptionChartCtx, {
            type: 'line',
            data: {
                labels: consumptionData.map(d => formatTime(d.timestamp)),
                datasets: [{
                    label: 'Energy Consumption (kW)',
                    data: consumptionData.map(d => d.consumption),
                    borderColor: '#3498db',
                    backgroundColor: 'rgba(52, 152, 219, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'kW'
                        }
                    }
                }
            }
        });
        
        // Update forecast chart
        if (forecastChart) forecastChart.destroy();
        forecastChart = new Chart(forecastChartCtx, {
            type: 'line',
            data: {
                labels: forecastData.map(d => formatTime(d.timestamp)),
                datasets: [{
                    label: 'Forecasted Consumption (kW)',
                    data: forecastData.map(d => d.consumption),
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'kW'
                        }
                    }
                }
            }
        });
        
        // Update peak hours chart
        if (peakHoursChart) peakHoursChart.destroy();
        peakHoursChart = new Chart(peakHoursChartCtx, {
            type: 'bar',
            data: {
                labels: peakHoursData.slice(0, 12).map(d => formatHour(d.hour)),
                datasets: [{
                    label: 'Average Consumption (kW)',
                    data: peakHoursData.slice(0, 12).map(d => d.avg_consumption),
                    backgroundColor: peakHoursData.slice(0, 12).map(d => 
                        d.hour >= 17 && d.hour <= 21 ? '#e74c3c' : 
                        d.hour >= 6 && d.hour <= 9 ? '#f39c12' : '#3498db'
                    ),
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'kW'
                        }
                    }
                }
            }
        });
    }
    
    // Update statistics
    function updateStats(consumptionData, peakHoursData, forecastData, statsData) {
        // Current consumption (latest reading)
        if (consumptionData.length > 0) {
            currentConsumptionEl.textContent = consumptionData[consumptionData.length - 1].consumption.toFixed(2);
        }
        
        // Today's peak
        if (statsData.today && statsData.today.max) {
            todayPeakEl.textContent = parseFloat(statsData.today.max).toFixed(2);
        }
        
        // Peak hour
        if (peakHoursData.length > 0) {
            peakHourEl.textContent = formatHour(peakHoursData[0].hour);
        }
        
        // Forecasted peak
        if (forecastData.length > 0) {
            const maxForecast = Math.max(...forecastData.map(d => d.consumption));
            forecastPeakEl.textContent = maxForecast.toFixed(2);
        }
    }
    
    // Update peak hours list
    function updatePeakHoursList(peakHoursData) {
        // Show top 5 peak hours
        const topPeakHours = peakHoursData.slice(0, 5);
        
        peakHoursList.innerHTML = '';
        topPeakHours.forEach(hourData => {
            const item = document.createElement('div');
            item.className = 'peak-hour-item';
            
            const hour = document.createElement('div');
            hour.className = 'hour';
            hour.textContent = formatHour(hourData.hour);
            
            const consumption = document.createElement('div');
            consumption.className = 'consumption';
            consumption.textContent = `${hourData.avg_consumption.toFixed(2)} kW`;
            
            if (hourData.hour >= 17 && hourData.hour <= 21) {
                const peakIndicator = document.createElement('span');
                peakIndicator.className = 'peak-indicator';
                peakIndicator.textContent = 'Evening Peak';
                hour.appendChild(peakIndicator);
            } else if (hourData.hour >= 6 && hourData.hour <= 9) {
                const peakIndicator = document.createElement('span');
                peakIndicator.className = 'peak-indicator';
                peakIndicator.textContent = 'Morning Peak';
                hour.appendChild(peakIndicator);
            }
            
            item.appendChild(hour);
            item.appendChild(consumption);
            peakHoursList.appendChild(item);
        });
    }
    
    // Generate data button event listener
    if (generateDataBtn) {
        generateDataBtn.addEventListener('click', function() {
            generateDataBtn.disabled = true;
            generateDataBtn.textContent = 'Generating...';
            
            // Try to get data from server first
            fetch('/api/generate_data', { 
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            })
            .then(response => {
                if (response.ok) {
                    return response.json();
                }
                throw new Error('Server not responding');
            })
            .then(result => {
                showNotification(`Generated ${result.records} sample records`, "success");
                // Reload the page after a short delay to show actual data
                setTimeout(() => {
                    window.location.reload();
                }, 2000);
            })
            .catch(error => {
                console.error('Error generating data:', error);
                // If server is not available, use demo data
                showNotification("Using demo data (server not available)", "info");
                generateSampleData();
            })
            .finally(() => {
                generateDataBtn.disabled = false;
                generateDataBtn.textContent = 'Generate Sample Data';
            });
        });
    }
    
    // Try to load real data first
    function loadRealData() {
        console.log("Loading real data from server");
        
        Promise.all([
            fetch('/api/consumption').then(res => res.ok ? res.json() : Promise.reject()),
            fetch('/api/peak_hours').then(res => res.ok ? res.json() : Promise.reject()),
            fetch('/api/forecast').then(res => res.ok ? res.json() : Promise.reject()),
            fetch('/api/consumption_stats').then(res => res.ok ? res.json() : Promise.reject())
        ])
        .then(([consumptionData, peakHoursData, forecastData, statsData]) => {
            console.log("Data loaded successfully from server");
            updateCharts(consumptionData, peakHoursData, forecastData);
            updateStats(consumptionData, peakHoursData, forecastData, statsData);
            updatePeakHoursList(peakHoursData);
        })
        .catch(error => {
            console.error('Error fetching data from server:', error);
            // If server data is not available, show message and generate sample data
            showNotification("Server data not available. Click 'Generate Sample Data' to load demo data.", "info");
        });
    }
    
    // Initialize the dashboard
    loadRealData();
});
// Show/hide loading indicator
function showLoading(show) {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
        loadingIndicator.style.display = show ? 'block' : 'none';
    }
}

// In the loadRealData function:
function loadRealData() {
    console.log("Loading real data from server");
    showLoading(true);
    
    Promise.all([
        // ... your fetch calls
    ])
    .then(([consumptionData, peakHoursData, forecastData, statsData]) => {
        console.log("Data loaded successfully from server");
        showLoading(false);
        updateCharts(consumptionData, peakHoursData, forecastData);
        updateStats(consumptionData, peakHoursData, forecastData, statsData);
        updatePeakHoursList(peakHoursData);
    })
    .catch(error => {
        console.error('Error fetching data from server:', error);
        showLoading(false);
        // If server data is not available, show message
        showNotification("Server data not available. Click 'Generate Sample Data' to load demo data.", "info");
    });
}

// Add event listener for demo data link
document.getElementById('load-demo-data')?.addEventListener('click', function(e) {
    e.preventDefault();
    generateSampleData();
    showLoading(false);
});