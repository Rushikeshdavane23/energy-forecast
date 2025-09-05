document.addEventListener('DOMContentLoaded', function() {
    const trendChartCtx = document.getElementById('trend-chart').getContext('2d');
    const todayAvgEl = document.getElementById('today-avg');
    const yesterdayAvgEl = document.getElementById('yesterday-avg');
    const thisWeekAvgEl = document.getElementById('this-week-avg');
    const lastWeekAvgEl = document.getElementById('last-week-avg');
    
    let trendChart;
    
    async function fetchAnalyticsData() {
        try {
            const [statsRes, consumptionRes] = await Promise.all([
                fetch('/api/consumption_stats'),
                fetch('/api/consumption?limit=168') // Last 7 days (24*7)
            ]);
            
            const statsData = await statsRes.json();
            const consumptionData = await consumptionRes.json();
            
            updateStats(statsData);
            updateTrendChart(consumptionData);
        } catch (error) {
            console.error('Error fetching analytics data:', error);
        }
    }
    
    function updateStats(statsData) {
        if (statsData.today && statsData.today.avg) {
            todayAvgEl.textContent = statsData.today.avg.toFixed(2) + ' kW';
        }
        
        if (statsData.yesterday && statsData.yesterday.avg) {
            yesterdayAvgEl.textContent = statsData.yesterday.avg.toFixed(2) + ' kW';
        }
        
        if (statsData.week_comparison) {
            thisWeekAvgEl.textContent = statsData.week_comparison.this_week.toFixed(2) + ' kW';
            lastWeekAvgEl.textContent = statsData.week_comparison.last_week.toFixed(2) + ' kW';
        }
    }
    
    function updateTrendChart(consumptionData) {
        // Group data by day
        const dailyData = {};
        consumptionData.forEach(item => {
            const date = moment(item.timestamp).format('YYYY-MM-DD');
            if (!dailyData[date]) {
                dailyData[date] = {
                    total: 0,
                    count: 0
                };
            }
            dailyData[date].total += item.consumption;
            dailyData[date].count++;
        });
        
        const dates = Object.keys(dailyData).sort();
        const averages = dates.map(date => (dailyData[date].total / dailyData[date].count).toFixed(2));
        
        if (trendChart) trendChart.destroy();
        trendChart = new Chart(trendChartCtx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [{
                    label: 'Daily Average Consumption (kW)',
                    data: averages,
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
    }
    
    fetchAnalyticsData();
});