import mysql.connector
import os
from dotenv import load_dotenv

load_dotenv()

try:
    conn = mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "elearning_chatbot")
    )
    cursor = conn.cursor()
    print("Connected.")
    
    cursor.execute("DESCRIBE users")
    rows = cursor.fetchall()
    columns = [r[0] for r in rows]
    print(f"Columns: {columns}")
    
    if 'status' not in columns:
        print("Adding status...")
        cursor.execute("ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'active'")
    
    if 'is_deleted' not in columns:
        print("Adding is_deleted...")
        cursor.execute("ALTER TABLE users ADD COLUMN is_deleted TINYINT(1) DEFAULT 0")

    if 'created_at' not in columns:
        print("Adding created_at...")
        cursor.execute("ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
        
    conn.commit()
    print("Success!")
    conn.close()
except Exception as e:
    print(f"Error: {e}")
