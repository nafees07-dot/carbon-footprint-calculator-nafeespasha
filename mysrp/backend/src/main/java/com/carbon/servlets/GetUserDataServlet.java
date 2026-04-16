package com.carbon.servlets;

import com.carbon.db.MongoClientProvider;
import com.google.gson.JsonObject;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.Sorts;
import org.bson.Document;

import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

@WebServlet(name = "GetUserDataServlet", urlPatterns = "/getUserData")
public class GetUserDataServlet extends BaseServlet {
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String userId = req.getParameter("userId");
        if (userId == null || userId.isEmpty()) {
            sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "userId is required.");
            return;
        }

        MongoDatabase database = MongoClientProvider.getDatabase();
        MongoCollection<Document> users = database.getCollection("users");
        MongoCollection<Document> emissions = database.getCollection("emissions");

        Document user = users.find(Filters.eq("_id", new org.bson.types.ObjectId(userId))).first();
        if (user == null) {
            sendError(resp, HttpServletResponse.SC_NOT_FOUND, "User not found.");
            return;
        }

        List<Document> list = emissions.find(Filters.eq("userId", userId)).sort(Sorts.orderBy(Sorts.ascending("year"), Sorts.ascending("monthIndex"))).into(new ArrayList<>());
        double previousTotal = 0;
        double latestTotal = 0;
        double reductionRate = 0;
        int records = list.size();
        double averageFuel = 0;
        double averageDistance = 0;
        double averageElectricity = 0;

        for (Document item : list) {
            averageFuel += item.getDouble("fuel");
            averageDistance += item.getDouble("distance");
            averageElectricity += item.getDouble("electricity");
        }

        if (records > 0) {
            averageFuel = averageFuel / records;
            averageDistance = averageDistance / records;
            averageElectricity = averageElectricity / records;
            latestTotal = list.get(records - 1).getDouble("totalCO2");
        }
        if (records > 1) {
            previousTotal = list.get(records - 2).getDouble("totalCO2");
            if (previousTotal > 0) {
                reductionRate = ((previousTotal - latestTotal) / previousTotal) * 100;
            }
        }

        JsonObject response = new JsonObject();
        response.addProperty("username", user.getString("username"));
        response.addProperty("email", user.getString("email"));
        response.addProperty("reductionRate", Math.round(reductionRate * 10.0) / 10.0);
        response.addProperty("savedRecords", records);
        response.addProperty("averageFuel", Math.round(averageFuel * 10.0) / 10.0);
        response.addProperty("averageDistance", Math.round(averageDistance * 10.0) / 10.0);
        response.addProperty("averageElectricity", Math.round(averageElectricity * 10.0) / 10.0);
        sendJson(resp, response);
    }
}
