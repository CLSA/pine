-- Patch to upgrade database to version 3.0

SET AUTOCOMMIT=0;

SOURCE question.sql
SOURCE question_option.sql
SOURCE stage.sql

SOURCE service.sql
SOURCE role_has_service.sql

SOURCE update_version_number.sql

COMMIT;
