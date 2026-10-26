FROM php:8.4-apache

# Cài đặt các extension thiết yếu cho Laravel (MySQL, Zip...)
RUN apt-get update && apt-get install -y \
    git \
    unzip \
    libzip-dev \
    && docker-php-ext-install pdo_mysql zip

# Bật Apache Rewrite cho đường dẫn đẹp của Laravel
RUN a2enmod rewrite

# Tự động trỏ Apache DocumentRoot thẳng vào thư mục public/ của Laravel
ENV APACHE_DOCUMENT_ROOT /var/www/html/public
RUN sed -ri -e 's!/var/www/html!$APACHE_DOCUMENT_ROOT!g' /etc/apache2/sites-available/*.conf
RUN sed -ri -e 's!/var/www/!$APACHE_DOCUMENT_ROOT!g' /etc/apache2/apache2.conf