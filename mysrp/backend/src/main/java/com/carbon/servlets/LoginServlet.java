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

@WebServlet(name = "LoginServlet", urlPatterns = "/login")
public class LoginServlet extends BaseServlet {
    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        JsonObject body = parseJson(req);
        String username = body.has("username") ? body.get("username").getAsString().trim() : "";
        String password = body.has("password") ? body.get("password").getAsString() : "";

        if (username.isEmpty() || password.isEmpty()) {
            sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Username and password are required.");
            return;
        }

        MongoDatabase database = MongoClientProvider.getDatabase();
        MongoCollection<Document> users = database.getCollection("users");

        Document user = users.find(Filters.and(Filters.eq("username", username), Filters.eq("password", password))).first();
        if (user == null) {
            sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Invalid credentials. Please check username and password.");
            return;
        }

        ObjectId id = user.getObjectId("_id");
        sendJson(resp, new LoginResponse(true, "Login successful.", id.toHexString(), user.getString("username"), user.getString("email")));
    }

    private static class LoginResponse extends JsonResponse {
        public final String userId;
        public final String username;
        public final String email;

        public LoginResponse(boolean success, String message, String userId, String username, String email) {
            super(success, message);
            this.userId = userId;
            this.username = username;
            this.email = email;
        }
    }
}
