import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-key-please-change')
    MYSQL_HOST = os.getenv('MYSQL_HOST', 'localhost')
    MYSQL_USER = os.getenv('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.getenv('MYSQL_PASSWORD', 'Rushikesh123')
    MYSQL_DB = os.getenv('MYSQL_DB', 'energy_forecast')
    MYSQL_PORT = int(os.getenv('MYSQL_PORT', 3306))