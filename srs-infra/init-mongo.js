// This script runs automatically when the MongoDB container initializes for the first time
db = db.getSiblingDB(process.env.MONGO_INITDB_DATABASE || 'srs_db');

print('Initializing database: ' + db.getName());

// Create an initial collection to persist the database
db.createCollection('healthcheck');
db.healthcheck.insertOne({
    status: 'ok',
    initializedAt: new Date()
});

print('MongoDB initialized successfully for database: ' + db.getName());
