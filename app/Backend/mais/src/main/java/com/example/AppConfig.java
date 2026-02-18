package com.example;

import net.sf.log4jdbc.sql.jdbcapi.DataSourceSpy;
import org.springframework.boot.autoconfigure.jdbc.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;

@Configuration
public class AppConfig {

    // ✅ This defines the DataSourceProperties bean explicitly
    @Bean
    @Primary
    @ConfigurationProperties("spring.datasource")
    public DataSourceProperties dataSourceProperties() {
        return new DataSourceProperties();
    }

    // ✅ Build the real datasource
    @Bean
    public DataSource realDataSource(DataSourceProperties properties) {
        return properties
                .initializeDataSourceBuilder()
                .build();
    }

    // ✅ Wrap with DataSourceSpy (for SQL logging)
    @Bean
    @Primary
    public DataSource dataSource(DataSource realDataSource) {
        return new DataSourceSpy(realDataSource);
    }
}
