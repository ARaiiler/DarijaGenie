package com.darijaGenuis.jakarta.hello;

import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Path("/users")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class UserResource {
    
    // In-memory storage (for production, use a database)
    private static final Map<String, User> users = new ConcurrentHashMap<>();
    private static final Map<String, List<TranslationHistoryItem>> userHistories = new ConcurrentHashMap<>();
    
    /**
     * User login endpoint
     * @param credentials Login credentials
     * @return User object if successful
     */
    @POST
    @Path("/login")
    public Response login(LoginRequest credentials) {
        try {
            if (credentials == null || credentials.getUsername() == null || 
                credentials.getPassword() == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Username and password are required")
                    .build();
            }
            
            String username = credentials.getUsername().trim();
            String password = credentials.getPassword();
            
            User user = users.get(username);
            
            if (user == null) {
                return Response.status(Response.Status.NOT_FOUND)
                    .entity("USER_NOT_FOUND")
                    .build();
            }
            
            if (!user.getPassword().equals(password)) {
                return Response.status(Response.Status.UNAUTHORIZED)
                    .entity("Invalid password")
                    .build();
            }
            
            // Return user without password
            UserResponse response = new UserResponse(user.getUsername(), user.getEmail());
            return Response.ok(response).build();
            
        } catch (Exception e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Login failed: " + e.getMessage())
                .build();
        }
    }
    
    /**
     * User signup endpoint
     * @param credentials Signup credentials
     * @return Newly created user object
     */
    @POST
    @Path("/signup")
    public Response signup(SignupRequest credentials) {
        try {
            if (credentials == null || credentials.getUsername() == null || 
                credentials.getPassword() == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Username and password are required")
                    .build();
            }
            
            String username = credentials.getUsername().trim();
            String password = credentials.getPassword();
            
            if (username.isEmpty() || password.isEmpty()) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("Username and password cannot be empty")
                    .build();
            }
            
            if (users.containsKey(username)) {
                return Response.status(Response.Status.CONFLICT)
                    .entity("Username already exists")
                    .build();
            }
            
            // Create new user
            User newUser = new User(username, password, credentials.getEmail());
            users.put(username, newUser);
            
            // Initialize empty history for the user
            userHistories.put(username, new ArrayList<>());
            
            // Return user without password
            UserResponse response = new UserResponse(newUser.getUsername(), newUser.getEmail());
            return Response.status(Response.Status.CREATED).entity(response).build();
            
        } catch (Exception e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Signup failed: " + e.getMessage())
                .build();
        }
    }
    
    /**
     * Get user's translation history
     * @param username Username
     * @return List of translation history items
     */
    @GET
    @Path("/{username}/history")
    public Response getHistory(@PathParam("username") String username) {
        try {
            if (!users.containsKey(username)) {
                return Response.status(Response.Status.NOT_FOUND)
                    .entity(Collections.emptyList())
                    .build();
            }
            
            List<TranslationHistoryItem> history = userHistories.getOrDefault(username, new ArrayList<>());
            return Response.ok(history).build();
            
        } catch (Exception e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity(Collections.emptyList())
                .build();
        }
    }
    
    /**
     * Add item to user's translation history
     * @param username Username
     * @param item History item to add
     * @return Success response
     */
    @POST
    @Path("/{username}/history")
    public Response addToHistory(@PathParam("username") String username, 
                                 TranslationHistoryItem item) {
        try {
            if (!users.containsKey(username)) {
                return Response.status(Response.Status.NOT_FOUND)
                    .entity("User not found")
                    .build();
            }
            
            if (item == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                    .entity("History item cannot be null")
                    .build();
            }
            
            List<TranslationHistoryItem> history = userHistories.computeIfAbsent(
                username, k -> new ArrayList<>());
            
            // Add timestamp if not present
            if (item.getTimestamp() == null || item.getTimestamp().isEmpty()) {
                item.setTimestamp(new Date().toString());
            }
            
            history.add(0, item); // Add to beginning of list
            
            // Keep only last 100 items
            if (history.size() > 100) {
                history.remove(history.size() - 1);
            }
            
            return Response.ok().entity("{\"message\":\"History item added successfully\"}").build();
            
        } catch (Exception e) {
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity("Failed to add history item: " + e.getMessage())
                .build();
        }
    }
    
    /**
     * Health check endpoint
     */
    @GET
    @Path("/health")
    @Produces(MediaType.TEXT_PLAIN)
    public Response health() {
        return Response.ok("User service is running. Users: " + users.size()).build();
    }
    
    // Data classes
    
    public static class User {
        private String username;
        private String password;
        private String email;
        
        public User() {}
        
        public User(String username, String password, String email) {
            this.username = username;
            this.password = password;
            this.email = email;
        }
        
        public String getUsername() {
            return username;
        }
        
        public void setUsername(String username) {
            this.username = username;
        }
        
        public String getPassword() {
            return password;
        }
        
        public void setPassword(String password) {
            this.password = password;
        }
        
        public String getEmail() {
            return email;
        }
        
        public void setEmail(String email) {
            this.email = email;
        }
    }
    
    public static class UserResponse {
        private String username;
        private String email;
        
        public UserResponse() {}
        
        public UserResponse(String username, String email) {
            this.username = username;
            this.email = email;
        }
        
        public String getUsername() {
            return username;
        }
        
        public void setUsername(String username) {
            this.username = username;
        }
        
        public String getEmail() {
            return email;
        }
        
        public void setEmail(String email) {
            this.email = email;
        }
    }
    
    public static class LoginRequest {
        private String username;
        private String password;
        
        public LoginRequest() {}
        
        public LoginRequest(String username, String password) {
            this.username = username;
            this.password = password;
        }
        
        public String getUsername() {
            return username;
        }
        
        public void setUsername(String username) {
            this.username = username;
        }
        
        public String getPassword() {
            return password;
        }
        
        public void setPassword(String password) {
            this.password = password;
        }
    }
    
    public static class SignupRequest {
        private String username;
        private String password;
        private String email;
        
        public SignupRequest() {}
        
        public SignupRequest(String username, String password, String email) {
            this.username = username;
            this.password = password;
            this.email = email;
        }
        
        public String getUsername() {
            return username;
        }
        
        public void setUsername(String username) {
            this.username = username;
        }
        
        public String getPassword() {
            return password;
        }
        
        public void setPassword(String password) {
            this.password = password;
        }
        
        public String getEmail() {
            return email;
        }
        
        public void setEmail(String email) {
            this.email = email;
        }
    }
    
    public static class TranslationHistoryItem {
        private String originalText;
        private String translatedText;
        private String direction;
        private String timestamp;
        
        public TranslationHistoryItem() {}
        
        public TranslationHistoryItem(String originalText, String translatedText, 
                                     String direction, String timestamp) {
            this.originalText = originalText;
            this.translatedText = translatedText;
            this.direction = direction;
            this.timestamp = timestamp;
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
        
        public String getDirection() {
            return direction;
        }
        
        public void setDirection(String direction) {
            this.direction = direction;
        }
        
        public String getTimestamp() {
            return timestamp;
        }
        
        public void setTimestamp(String timestamp) {
            this.timestamp = timestamp;
        }
    }
}