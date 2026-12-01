
# import os
# from pathlib import Path

# from pymongo import MongoClient
# from pymongo.errors import PyMongoError
# from dotenv import load_dotenv


# # Load the .env file from the backend folder
# ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
# load_dotenv(dotenv_path=ENV_PATH)


# # Read database configuration
# MONGO_URI = os.getenv("MONGO_URI")
# DATABASE_NAME = os.getenv("DATABASE_NAME", "nivorix")


# # MongoDB connection variables
# client = None
# db = None


# def connect_to_mongodb():
#     """Connect to the NIVORIX MongoDB database."""

#     global client, db

#     if not MONGO_URI:
#         raise ValueError(
#             "MONGO_URI is missing. Please check your backend/.env file."
#         )

#     try:
#         client = MongoClient(
#             MONGO_URI,
#             serverSelectionTimeoutMS=10000
#         )

#         # Test whether MongoDB is reachable
#         client.admin.command("ping")

#         # Select the NIVORIX database
#         db = client[DATABASE_NAME]

#         print("Successfully connected to MongoDB!")
#         print(f"Database name: {DATABASE_NAME}")

#         return db

#     except PyMongoError as error:
#         print(f"MongoDB connection failed: {error}")
#         raise


# def close_mongodb_connection():
#     """Close the MongoDB connection."""

#     global client, db

#     if client is not None:
#         client.close()
#         client = None
#         db = None

#         print("MongoDB connection closed.")





import os
from pathlib import Path

import certifi
from dotenv import load_dotenv
from pymongo import MongoClient

# Backend directory
BASE_DIR = Path(__file__).resolve().parent.parent

# Load environment variables
load_dotenv(BASE_DIR / ".env")

client = None
db = None


def connect_to_mongodb():
    global client, db

    mongo_uri = os.getenv("MONGO_URI")
    database_name = os.getenv("DATABASE_NAME", "nivorix")

    if not mongo_uri:
        raise ValueError(
            "MONGO_URI is missing. Check backend/.env"
        )

    try:
        client = MongoClient(
            mongo_uri,
            tls=True,
            tlsCAFile=certifi.where(),
            serverSelectionTimeoutMS=15000,
            connectTimeoutMS=15000
        )

        # Verify MongoDB connection
        client.admin.command("ping")

        db = client[database_name]

        print("MongoDB Atlas connected successfully!")
        print(f"Database: {database_name}")

        return db

    except Exception as e:
        if client is not None:
            client.close()
            client = None
            db = None

        print("MongoDB connection failed!")
        print(f"Error: {e}")

        raise


def close_mongodb_connection():
    global client, db

    if client is not None:
        client.close()
        client = None
        db = None

        print("MongoDB connection closed.")
