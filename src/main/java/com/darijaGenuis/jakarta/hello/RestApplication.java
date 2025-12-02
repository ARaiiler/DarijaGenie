package com.darijaGenuis.jakarta.hello;

import jakarta.ws.rs.ApplicationPath;
import jakarta.ws.rs.core.Application;
import java.util.HashSet;
import java.util.Set;

/**
 * JAX-RS Application Configuration
 * Maps all REST resources under /api
 */
@ApplicationPath("/api")
public class RestApplication extends Application {
    
    @Override
    public Set<Class<?>> getClasses() {
        Set<Class<?>> resources = new HashSet<>();
        
        // Register REST resources
        resources.add(TranslatorResource.class);
        resources.add(UserResource.class);
        
        // Register CORS filter
        resources.add(CorsFilter.class);
        
        return resources;
    }
}