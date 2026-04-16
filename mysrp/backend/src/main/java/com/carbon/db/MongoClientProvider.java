package com.carbon.db;

import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoDatabase;

public class MongoClientProvider {
    private static final String CONNECTION_STRING = System.getenv().containsKey("MONGO_URI")
            ? System.getenv("MONGO_URI")
            : "mongodb://localhost:27017";

    private static final MongoClient CLIENT = MongoClients.create(CONNECTION_STRING);
    private static final MongoDatabase DATABASE = CLIENT.getDatabase("carbondb");

    public static MongoDatabase getDatabase() {
        return DATABASE;
    }
}
