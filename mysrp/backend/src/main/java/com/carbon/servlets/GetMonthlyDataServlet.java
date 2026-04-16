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
import java.util.List;

@WebServlet(name = "GetMonthlyDataServlet", urlPatterns = "/getMonthlyData")
public class GetMonthlyDataServlet extends BaseServlet {
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String userId = req.getParameter("userId");
        String yearValue = req.getParameter("year");
        String month = req.getParameter("month");

        if (userId == null || userId.isEmpty() || yearValue == null || yearValue.isEmpty()) {
            sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "userId and year are required.");
            return;
        }

        int year = Integer.parseInt(yearValue);
        MongoDatabase database = MongoClientProvider.getDatabase();
        MongoCollection<Document> emissions = database.getCollection("emissions");

        List<Document> list = new ArrayList<>();
        if (month == null || month.isEmpty() || month.equalsIgnoreCase("All")) {
            emissions.find(Filters.and(Filters.eq("userId", userId), Filters.eq("year", year)))
                    .sort(Sorts.orderBy(Sorts.ascending("monthIndex"))).into(list);
        } else {
            emissions.find(Filters.and(Filters.eq("userId", userId), Filters.eq("year", year), Filters.eq("month", month)))
                    .sort(Sorts.orderBy(Sorts.ascending("monthIndex"))).into(list);
        }

        JsonArray records = new JsonArray();
        for (Document item : list) {
            JsonObject record = new JsonObject();
            record.addProperty("userId", item.getString("userId"));
            record.addProperty("year", item.getInteger("year"));
            record.addProperty("month", item.getString("month"));
            record.addProperty("monthIndex", item.getInteger("monthIndex"));
            record.addProperty("fuel", item.getDouble("fuel"));
            record.addProperty("distance", item.getDouble("distance"));
            record.addProperty("electricity", item.getDouble("electricity"));
            record.addProperty("totalCO2", item.getDouble("totalCO2"));
            records.add(record);
        }

        JsonObject response = new JsonObject();
        response.add("records", records);
        sendJson(resp, response);
    }
}
