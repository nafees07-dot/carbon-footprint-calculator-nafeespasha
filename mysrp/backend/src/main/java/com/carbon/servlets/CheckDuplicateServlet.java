package com.carbon.servlets;

import com.carbon.db.MongoClientProvider;
import com.google.gson.JsonObject;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.Filters;
import org.bson.Document;

import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

@WebServlet(name = "CheckDuplicateServlet", urlPatterns = "/checkDuplicate")
public class CheckDuplicateServlet extends BaseServlet {
    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        JsonObject body = parseJson(req);
        String userId = body.has("userId") ? body.get("userId").getAsString() : "";
        int year = body.has("year") ? body.get("year").getAsInt() : 0;
        String month = body.has("month") ? body.get("month").getAsString() : "";

        if (userId.isEmpty() || year <= 0 || month.isEmpty()) {
            sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "A valid userId, year, and month are required.");
            return;
        }

        MongoDatabase database = MongoClientProvider.getDatabase();
        MongoCollection<Document> emissions = database.getCollection("emissions");
        Document existing = emissions.find(Filters.and(Filters.eq("userId", userId), Filters.eq("year", year), Filters.eq("month", month))).first();

        sendJson(resp, new DuplicateResponse(existing != null));
    }

    private static class DuplicateResponse {
        public final boolean exists;

        DuplicateResponse(boolean exists) {
            this.exists = exists;
        }
    }
}
