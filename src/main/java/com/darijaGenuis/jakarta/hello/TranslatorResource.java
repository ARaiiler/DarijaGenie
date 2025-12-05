package com.darijaGenuis.jakarta.hello;

import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;
import org.json.JSONArray;

@Path("/translator")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TranslatorResource {
    
    private String getApiKey() {
        String apiKey = System.getenv("GEMINI_API_KEY");
        if (apiKey == null || apiKey.trim().isEmpty()) {
            System.err.println("WARNING: GEMINI_API_KEY environment variable not set!");
            return null;
        }
        return apiKey.trim();
    }
    private static final String GEMINI_API_URL = 
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
    
    
    @POST
    @Path("/translate")
    public Response translate(TranslationRequest request) {
        try {
            if (request == null || request.getText() == null || request.getText().trim().isEmpty()) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity(new ErrorResponse("Text cannot be empty"))
                    .build();
            }
            
            String englishText = request.getText();
            String darijaTranslation = callGeminiAPI(englishText);
            
            TranslationResponse response = new TranslationResponse(
                englishText, 
                darijaTranslation, 
                "success"
            );
            
            return Response.ok(response).build();
            
        } catch (Exception e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity(new ErrorResponse("Translation failed: " + e.getMessage()))
                .build();
        }
    }
    
    /**
     * Calls Google Gemini API to perform the translation
     * @param englishText The text to translate
     * @return Translated text in Darija
     * @throws Exception if API call fails
     */
    private String callGeminiAPI(String englishText) throws Exception {
        URL url = new URL(GEMINI_API_URL + "?key=" + API_KEY);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setDoOutput(true);
        
        // Create the prompt for Gemini
        String prompt = String.format(
            "Translate the following English text to Moroccan Arabic Dialect (Darija). " +
            "Provide only the Darija translation without any explanations or additional text:\n\n%s",
            englishText
        );
        
        // Build the request body
        JSONObject requestBody = new JSONObject();
        JSONArray contents = new JSONArray();
        JSONObject content = new JSONObject();
        JSONArray parts = new JSONArray();
        JSONObject part = new JSONObject();
        
        part.put("text", prompt);
        parts.put(part);
        content.put("parts", parts);
        contents.put(content);
        requestBody.put("contents", contents);
        
        // Send request
        try (OutputStream os = conn.getOutputStream()) {
            byte[] input = requestBody.toString().getBytes("utf-8");
            os.write(input, 0, input.length);
        }
        
        // Read response
        int responseCode = conn.getResponseCode();
        if (responseCode != 200) {
            throw new RuntimeException("Gemini API returned error code: " + responseCode);
        }
        
        StringBuilder response = new StringBuilder();
        try (BufferedReader br = new BufferedReader(
                new InputStreamReader(conn.getInputStream(), "utf-8"))) {
            String responseLine;
            while ((responseLine = br.readLine()) != null) {
                response.append(responseLine.trim());
            }
        }
        
        // Parse response
        JSONObject jsonResponse = new JSONObject(response.toString());
        String translation = jsonResponse
            .getJSONArray("candidates")
            .getJSONObject(0)
            .getJSONObject("content")
            .getJSONArray("parts")
            .getJSONObject(0)
            .getString("text");
        
        return translation.trim();
    }
    
    /**
     * Health check endpoint
     */
    @GET
    @Path("/health")
    @Produces(MediaType.TEXT_PLAIN)
    public Response health() {
        return Response.ok("Translator service is running").build();
    }
    
    // Inner classes for request/response handling
    
    public static class TranslationRequest {
        private String text;
        
        public TranslationRequest() {}
        
        public TranslationRequest(String text) {
            this.text = text;
        }
        
        public String getText() {
            return text;
        }
        
        public void setText(String text) {
            this.text = text;
        }
    }
    
    public static class TranslationResponse {
        private String originalText;
        private String translatedText;
        private String status;
        
        public TranslationResponse() {}
        
        public TranslationResponse(String originalText, String translatedText, String status) {
            this.originalText = originalText;
            this.translatedText = translatedText;
            this.status = status;
        }
        
        public String getOriginalText() {
            return originalText;
        }
        
        public void setOriginalText(String originalText) {
            this.originalText = originalText;
        }
        
        public String getTranslatedText() {
            return translatedText;
        }
        
        public void setTranslatedText(String translatedText) {
            this.translatedText = translatedText;
        }
        
        public String getStatus() {
            return status;
        }
        
        public void setStatus(String status) {
            this.status = status;
        }
    }
    
    public static class ErrorResponse {
        private String error;
        
        public ErrorResponse() {}
        
        public ErrorResponse(String error) {
            this.error = error;
        }
        
        public String getError() {
            return error;
        }
        
        public void setError(String error) {
            this.error = error;
        }
    }
}