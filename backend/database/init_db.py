
from database.connection import connect_to_mongodb


def initialize_database():

    db = connect_to_mongodb()

    collections = [
        "users",
        "assessments",
        "conversations"
    ]

    existing_collections = db.list_collection_names()

    for collection in collections:

        if collection not in existing_collections:
            db.create_collection(collection)
            print(f"Created collection: {collection}")
        else:
            print(f"Collection already exists: {collection}")

    print("\nNIVORIX database initialized successfully!")


if __name__ == "__main__":
    initialize_database()
