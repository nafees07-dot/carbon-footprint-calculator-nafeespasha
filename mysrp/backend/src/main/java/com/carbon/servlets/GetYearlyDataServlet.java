package com.carbon.servlets;

import com.carbon.db.MongoClientProvider;
import com.google.gson.JsonArray;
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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@WebServlet(name = "GetYearlyDataServlet", urlPatterns = "/getYearlyData")
public class GetYearlyDataServlet extends BaseServlet {
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String userId = req.getParameter("userId");
        if (userId == null || userId.isEmpty()) {
            sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "userId is required.");
            return;
        }

        MongoDatabase database = MongoClientProvider.getDatabase();
        MongoCollection<Document> emissions = database.getCollection("emissions");

        List<Document> list = emissions.find(Filters.eq("userId", userId))
                .sort(Sorts.orderBy(Sorts.ascending("year"), Sorts.ascending("monthIndex")))
                .into(new ArrayList<>());

        JsonArray records = new JsonArray();
        Map<Integer, Double> totalsByYear = new LinkedHashMap<>();

        for (Document item : list) {
            int year = item.getInteger("year");
            totalsByYear.put(year, totalsByYear.getOrDefault(year, 0.0) + item.getDouble("totalCO2"));
            JsonObject record = new JsonObject();
            record.addProperty("userId", item.getString("userId"));
            record.addProperty("year", year);
            record.addProperty("month", item.getString("month"));
            record.addProperty("monthIndex", item.getInteger("monthIndex"));
            record.addProperty("fuel", item.getDouble("fuel"));
            record.addProperty("distance", item.getDouble("distance"));
            record.addProperty("electricity", item.getDouble("electricity"));
            record.addProperty("totalCO2", item.getDouble("totalCO2"));
            records.add(record);
        }

        JsonArray yearsArray = new JsonArray();
        JsonObject totalsJson = new JsonObject();
        for (Integer year : totalsByYear.keySet()) {
            yearsArray.add(year);
            totalsJson.addProperty(String.valueOf(year), Math.round(totalsByYear.get(year) * 10.0) / 10.0);
        }

        JsonObject response = new JsonObject();
        response.add("years", yearsArray);
        response.add("records", records);
        response.add("yearlyTotals", totalsJson);
        sendJson(resp, response);
    }
}
