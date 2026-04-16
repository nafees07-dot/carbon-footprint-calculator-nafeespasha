package com.carbon.servlets;

import com.google.gson.Gson;
import com.google.gson.JsonObject;

import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

public abstract class BaseServlet extends HttpServlet {
    protected static final Gson gson = new Gson();

    protected JsonObject parseJson(HttpServletRequest request) throws IOException {
        return gson.fromJson(request.getReader(), JsonObject.class);
    }

    protected void sendJson(HttpServletResponse response, Object payload) throws IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(gson.toJson(payload));
    }

    protected void sendError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        sendJson(response, new JsonResponse(false, message));
    }

    protected static class JsonResponse {
        public final boolean success;
        public final String message;

        public JsonResponse(boolean success, String message) {
            this.success = success;
            this.message = message;
        }
    }
}
