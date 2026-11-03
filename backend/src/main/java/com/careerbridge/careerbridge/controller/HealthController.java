package com.careerbridge.careerbridge.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    @Autowired
    private DataSource dataSource;

    @GetMapping("/database")
    public ResponseEntity<Map<String, String>> checkDatabase() {
        Map<String, String> response = new HashMap<>();
        try (Connection connection = dataSource.getConnection()) {
            if (connection.isValid(1000)) {
                response.put("status", "UP");
                response.put("database", "connected");
                return ResponseEntity.ok(response);
            } else {
                response.put("status", "DOWN");
                response.put("database", "disconnected");
                return ResponseEntity.status(500).body(response);
            }
        } catch (Exception e) {
            response.put("status", "DOWN");
            response.put("database", "error: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
}
