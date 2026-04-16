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
import java.util.Date;

@WebServlet(name = "SaveEmissionServlet", urlPatterns = "/saveEmission")
public class SaveEmissionServlet extends BaseServlet {
    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        JsonObject body = parseJson(req);
        String userId = body.has("userId") ? body.get("userId").getAsString() : "";
        int year = body.has("year") ? body.get("year").getAsInt() : 0;
        String month = body.has("month") ? body.get("month").getAsString() : "";
        double fuel = body.has("fuel") ? body.get("fuel").getAsDouble() : 0;
        double distance = body.has("distance") ? body.get("distance").getAsDouble() : 0;
        double electricity = body.has("electricity") ? body.get("electricity").getAsDouble() : 0;
        double totalCO2 = body.has("totalCO2") ? body.get("totalCO2").getAsDouble() : 0;

        if (userId.isEmpty() || year <= 0 || month.isEmpty()) {
            sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "A valid userId, year, and month are required.");
            return;
        }

        MongoDatabase database = MongoClientProvider.getDatabase();
        MongoCollection<Document> emissions = database.getCollection("emissions");
        Document existing = emissions.find(Filters.and(Filters.eq("userId", userId), Filters.eq("year", year), Filters.eq("month", month))).first();
        if (existing != null) {
            sendError(resp, HttpServletResponse.SC_CONFLICT, "Data already exists for this month.");
            return;
        }

        Document emission = new Document("userId", userId)
                .append("year", year)
                .append("month", month)
                .append("monthIndex", getMonthIndex(month))
                .append("fuel", fuel)
                .append("distance", distance)
                .append("electricity", electricity)
                .append("totalCO2", totalCO2)
                .append("createdAt", new Date());

        emissions.insertOne(emission);
        sendJson(resp, new BaseServlet.JsonResponse(true, "Emission record saved."));
    }

    private int getMonthIndex(String month) {
        switch (month) {
            case "January": return 1;
            case "February": return 2;
            case "March": return 3;
            case "April": return 4;
            case "May": return 5;
            case "June": return 6;
            case "July": return 7;
            case "August": return 8;
            case "September": return 9;
            case "October": return 10;
            case "November": return 11;
            case "December": return 12;
            default: return 0;
        }
    }
}
