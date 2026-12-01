SELECT "Updating services" AS "";

INSERT IGNORE INTO service (subject, method, resource, restricted) VALUES
("role", "GET", 1, 1),
("role", "PATCH", 1, 1);
