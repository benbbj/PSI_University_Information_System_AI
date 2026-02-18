# Simple Postgres image that initializes the database using db.sql
# Place this Dockerfile next to your db.sql file and build from this directory

FROM postgres:16-alpine

# Default credentials (change for production)
ENV POSTGRES_DB=UIS
ENV POSTGRES_USER=postgres
ENV POSTGRES_PASSWORD=bemi1

# Copy the SQL initialization script — Postgres image runs any *.sql in this folder on first start
COPY db.sql /docker-entrypoint-initdb.d/init.sql

# Persist DB data
VOLUME ["/var/lib/postgresql/data"]

EXPOSE 5432

# The official Postgres image's entrypoint will handle starting the server and running init scripts
