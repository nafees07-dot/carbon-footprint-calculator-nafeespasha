package com.carbon.servlets;

import com.carbon.db.MongoClientProvider;
import com.google.gson.JsonObject;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.Filters;
import org.bson.Document;
import org.bson.types.ObjectId;

import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

@WebServlet(name = "RegisterServlet", urlPatterns = "/register")
public class RegisterServlet extends BaseServlet {
    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        JsonObject body = parseJson(req);
        String username = body.has("username") ? body.get("username").getAsString().trim() : "";
        String email = body.has("email") ? body.get("email").getAsString().trim() : "";
        String password = body.has("password") ? body.get("password").getAsString() : "";

        if (username.isEmpty() || email.isEmpty() || password.isEmpty()) {
            sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "All registration fields are required.");
            return;
        }

        MongoDatabase database = MongoClientProvider.getDatabase();
        MongoCollection<Document> users = database.getCollection("users");

        Document existing = users.find(Filters.or(Filters.eq("username", username), Filters.eq("email", email))).first();
        if (existing != null) {
            sendError(resp, HttpServletResponse.SC_CONFLICT, "A user with the same username or email already exists.");
            return;
        }

        Document user = new Document("username", username)
                .append("email", email)
                .append("password", password);

        users.insertOne(user);
        ObjectId id = user.getObjectId("_id");

        sendJson(resp, new RegistrationResponse(true, "User registered successfully.", id.toHexString(), username, email));
    }

    private static class RegistrationResponse extends JsonResponse {
        public final String userId;
        public final String username;
        public final String email;

        public RegistrationResponse(boolean success, String message, String userId, String username, String email) {
            super(success, message);
            this.userId = userId;
            this.username = username;
            this.email = email;
        }
    }
}
