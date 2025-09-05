from flask import Flask, jsonify, render_template, request, session
from flask_cors import CORS
import mysql.connector
import pandas as pd
from prophet import Prophet
import json
from datetime import datetime, timedelta
import random
from config import Config
from database import get_db_connection, init_db

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)

# Initialize database
init_db()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/analytics')
def analytics():
    return render_template('analytics.html')

@app.route('/settings')
def settings():
    return render_template('settings.html')

# API Routes
@app.route('/api/consumption', methods=['GET'])
def get_consumption():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    # Get the last 48 hours of data
    query = "SELECT timestamp, consumption FROM energy_consumption ORDER BY timestamp DESC LIMIT 48"
    cursor.execute(query)
    data = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return jsonify(data)

@app.route('/api/peak_hours', methods=['GET'])
def get_peak_hours():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    query = """
        SELECT HOUR(timestamp) as hour, AVG(consumption) as avg_consumption 
        FROM energy_consumption 
        WHERE timestamp >= NOW() - INTERVAL 7 DAY
        GROUP BY HOUR(timestamp) 
        ORDER BY avg_consumption DESC
    """
    cursor.execute(query)
    data = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return jsonify(data)

@app.route('/api/forecast', methods=['GET'])
def get_forecast():
    conn = get_db_connection()
    
    # Get historical data for forecasting
    query = "SELECT timestamp, consumption FROM energy_consumption WHERE timestamp >= NOW() - INTERVAL 30 DAY ORDER BY timestamp"
    df = pd.read_sql(query, conn)
    conn.close()
    
    if len(df) < 24:
        return jsonify({"error": "Not enough data for forecasting"})
    
    # Prepare data for Prophet
    prophet_df = df.rename(columns={'timestamp': 'ds', 'consumption': 'y'})
    
    # Train model
    model = Prophet(daily_seasonality=True, yearly_seasonality=False)
    model.fit(prophet_df)
    
    # Create future dataframe (next 24 hours)
    future = model.make_future_dataframe(periods=24, freq='H')
    forecast = model.predict(future)
    
    # Extract the forecasted values
    forecast_df = forecast[['ds', 'yhat', 'yhat_lower', 'yhat_upper']].tail(24)
    forecast_df = forecast_df.rename(columns={'ds': 'timestamp', 'yhat': 'consumption'})
    
    return forecast_df.to_json(orient='records')

@app.route('/api/generate_data', methods=['POST'])
def generate_data():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Clear existing data
    cursor.execute("DELETE FROM energy_consumption")
    
    # Generate 30 days of sample data (hourly)
    base_time = datetime.now() - timedelta(days=30)
    data = []
    
    for i in range(30*24):  # 30 days * 24 hours
        timestamp = base_time + timedelta(hours=i)
        
        # Create consumption pattern (higher during day, lower at night)
        hour = timestamp.hour
        if 6 <= hour <= 9:  # Morning peak
            consumption = random.uniform(3.5, 5.0)
        elif 17 <= hour <= 21:  # Evening peak
            consumption = random.uniform(4.0, 5.5)
        else:  # Off-peak
            consumption = random.uniform(1.0, 3.0)
        
        # Add some randomness and weekly pattern (lower on weekends)
        day = timestamp.weekday()
        if day >= 5:  # Weekend
            consumption *= 0.7
        
        consumption += random.uniform(-0.5, 0.5)
        
        temperature = random.uniform(15, 30)
        humidity = random.uniform(30, 80)
        
        data.append((timestamp, consumption, temperature, humidity))
    
    # Insert generated data
    query = "INSERT INTO energy_consumption (timestamp, consumption, temperature, humidity) VALUES (%s, %s, %s, %s)"
    cursor.executemany(query, data)
    conn.commit()
    
    cursor.close()
    conn.close()
    
    return jsonify({"message": "Sample data generated successfully", "records": len(data)})

@app.route('/api/settings', methods=['GET', 'POST'])
def handle_settings():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    if request.method == 'GET':
        cursor.execute("SELECT * FROM user_settings WHERE id = 1")
        settings = cursor.fetchone()
        return jsonify(settings)
    
    elif request.method == 'POST':
        data = request.get_json()
        threshold = data.get('threshold', 4.0)
        notification_enabled = data.get('notification_enabled', True)
        
        cursor.execute(
            "UPDATE user_settings SET threshold = %s, notification_enabled = %s WHERE id = 1",
            (threshold, notification_enabled)
        )
        conn.commit()
        
        return jsonify({"message": "Settings updated successfully"})

@app.route('/api/consumption_stats', methods=['GET'])
def get_consumption_stats():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    # Today's consumption
    cursor.execute("""
        SELECT AVG(consumption) as avg, MAX(consumption) as max, MIN(consumption) as min 
        FROM energy_consumption 
        WHERE DATE(timestamp) = CURDATE()
    """)
    today_stats = cursor.fetchone()
    
    # Yesterday's consumption
    cursor.execute("""
        SELECT AVG(consumption) as avg, MAX(consumption) as max, MIN(consumption) as min 
        FROM energy_consumption 
        WHERE DATE(timestamp) = CURDATE() - INTERVAL 1 DAY
    """)
    yesterday_stats = cursor.fetchone()
    
    # This week vs last week
    cursor.execute("""
        SELECT AVG(consumption) as avg_consumption 
        FROM energy_consumption 
        WHERE YEARWEEK(timestamp, 1) = YEARWEEK(CURDATE(), 1)
    """)
    this_week = cursor.fetchone()
    
    cursor.execute("""
        SELECT AVG(consumption) as avg_consumption 
        FROM energy_consumption 
        WHERE YEARWEEK(timestamp, 1) = YEARWEEK(CURDATE() - INTERVAL 1 WEEK, 1)
    """)
    last_week = cursor.fetchone()
    
    cursor.close()
    conn.close()
    
    return jsonify({
        "today": today_stats,
        "yesterday": yesterday_stats,
        "week_comparison": {
            "this_week": this_week['avg_consumption'] if this_week else 0,
            "last_week": last_week['avg_consumption'] if last_week else 0
        }
    })

if __name__ == '__main__':
    app.run(debug=True)