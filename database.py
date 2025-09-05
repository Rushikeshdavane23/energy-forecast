import mysql.connector
from config import Config

def get_db_connection():
    return mysql.connector.connect(
        host=Config.MYSQL_HOST,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=Config.MYSQL_DB,
        port=Config.MYSQL_PORT
    )

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Create energy_consumption table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS energy_consumption (
            id INT AUTO_INCREMENT PRIMARY KEY,
            timestamp DATETIME NOT NULL,
            consumption FLOAT NOT NULL,
            temperature FLOAT,
            humidity FLOAT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX timestamp_idx (timestamp)
        )
    """)
    
    # Create peak_hours table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS peak_hours (
            id INT AUTO_INCREMENT PRIMARY KEY,
            hour INT NOT NULL,
            avg_consumption FLOAT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Create user_settings table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_settings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            threshold FLOAT DEFAULT 4.0,
            notification_enabled BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    """)
    
    # Insert default settings if not exists
    cursor.execute("INSERT IGNORE INTO user_settings (id) VALUES (1)")
    
    conn.commit()
    cursor.close()
    conn.close()