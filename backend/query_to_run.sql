CREATE USER 'itadms_user'@'localhost' IDENTIFIED BY 'itadms123';
GRANT ALL PRIVILEGES ON itadms.* TO 'itadms_user'@'localhost';
FLUSH PRIVILEGES;