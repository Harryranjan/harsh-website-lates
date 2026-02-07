# Server Migration Guide: VPS to VPS

Complete step-by-step guide for migrating web applications from one VPS server to another, based on real-world migration experience.

## Table of Contents

- [Pre-Migration Checklist](#pre-migration-checklist)
- [1. New Server Setup](#1-new-server-setup)
- [2. File Transfer](#2-file-transfer)
- [3. Database Migration](#3-database-migration)
- [4. Environment Configuration](#4-environment-configuration)
- [5. Nginx Setup](#5-nginx-setup)
- [6. SSL Certificate Migration](#6-ssl-certificate-migration)
- [7. PM2 Process Management](#7-pm2-process-management)
- [8. DNS Updates](#8-dns-updates)
- [9. Testing & Verification](#9-testing--verification)
- [10. Troubleshooting](#10-troubleshooting)

---

## Pre-Migration Checklist

### Information to Gather

- [ ] Old server IP address
- [ ] New server IP address
- [ ] List of all domains/subdomains
- [ ] Database credentials (MySQL, PostgreSQL)
- [ ] List of all running applications
- [ ] PM2 process names and configurations
- [ ] SSL certificate locations
- [ ] Environment variables for each application

### Backup Everything

```bash
# On OLD server - Create backup directory
mkdir -p /root/migration-backup/$(date +%Y%m%d)

# Backup databases
mysqldump -u root -p --all-databases > /root/migration-backup/$(date +%Y%m%d)/all-databases.sql
sudo -u postgres pg_dumpall > /root/migration-backup/$(date +%Y%m%d)/all-postgres-databases.sql

# Backup web files
tar -czf /root/migration-backup/$(date +%Y%m%d)/www-backup.tar.gz /var/www/

# Backup nginx configs
tar -czf /root/migration-backup/$(date +%Y%m%d)/nginx-backup.tar.gz /etc/nginx/

# Backup SSL certificates
tar -czf /root/migration-backup/$(date +%Y%m%d)/ssl-backup.tar.gz /etc/letsencrypt/

# Backup PM2 configurations
pm2 save
tar -czf /root/migration-backup/$(date +%Y%m%d)/pm2-backup.tar.gz ~/.pm2/
```

---

## 1. New Server Setup

### Update System

```bash
# SSH into NEW server
ssh root@NEW_SERVER_IP

# Update system packages
apt update && apt upgrade -y
```

### Install Required Software

#### Node.js (v18.x)

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs
node --version
npm --version
```

#### Nginx

```bash
apt install -y nginx
nginx -v
systemctl status nginx
```

#### MySQL

```bash
apt install -y mysql-server
systemctl status mysql

# Secure MySQL installation
mysql_secure_installation
```

#### PostgreSQL

```bash
apt install -y postgresql postgresql-contrib
systemctl status postgresql
sudo -u postgres psql --version
```

#### PM2

```bash
npm install -g pm2
pm2 --version
```

#### Certbot (for SSL)

```bash
apt install -y certbot python3-certbot-nginx
certbot --version
```

#### Additional Tools

```bash
apt install -y git curl wget nano vim unzip
```

---

## 2. File Transfer

### Method 1: Using rsync (Recommended)

```bash
# From NEW server, pull files from OLD server
rsync -avz -e ssh root@OLD_SERVER_IP:/var/www/ /var/www/

# For specific project
rsync -avz -e ssh root@OLD_SERVER_IP:/var/www/project-name/ /var/www/project-name/
```

### Method 2: Using tar + scp

```bash
# On OLD server - Create archive
cd /var/www/
tar -czf project-name.tar.gz project-name/

# Transfer to NEW server
scp project-name.tar.gz root@NEW_SERVER_IP:/var/www/

# On NEW server - Extract
cd /var/www/
tar -xzf project-name.tar.gz
rm project-name.tar.gz
```

### Set Proper Permissions

```bash
# On NEW server
chown -R www-data:www-data /var/www/
chmod -R 755 /var/www/
```

---

## 3. Database Migration

### MySQL Migration

#### Export from OLD Server

```bash
# Export specific database
mysqldump -u root -p database_name > database_name.sql

# Export all databases
mysqldump -u root -p --all-databases > all_databases.sql

# Transfer to NEW server
scp database_name.sql root@NEW_SERVER_IP:/root/
```

#### Import to NEW Server

```bash
# Create database
mysql -u root -p
CREATE DATABASE database_name CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;

# Import database
mysql -u root -p database_name < /root/database_name.sql

# Verify import
mysql -u root -p
USE database_name;
SHOW TABLES;
SELECT COUNT(*) FROM table_name;
EXIT;

# Create database user
mysql -u root -p
CREATE USER 'app_user'@'localhost' IDENTIFIED BY 'secure_password';
GRANT ALL PRIVILEGES ON database_name.* TO 'app_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### PostgreSQL Migration

#### Export from OLD Server

```bash
# Export specific database
sudo -u postgres pg_dump database_name > database_name.sql

# Export all databases
sudo -u postgres pg_dumpall > all_databases.sql

# Transfer to NEW server
scp database_name.sql root@NEW_SERVER_IP:/root/
```

#### Import to NEW Server

```bash
# Create database and user
sudo -u postgres psql
CREATE DATABASE database_name;
CREATE USER app_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE database_name TO app_user;
\q

# Import database
sudo -u postgres psql database_name < /root/database_name.sql

# Verify import
sudo -u postgres psql
\c database_name
\dt
SELECT COUNT(*) FROM table_name;
\q

# Fix PostgreSQL authentication (if needed)
nano /etc/postgresql/16/main/pg_hba.conf
# Change: peer -> md5 for local connections
# local   all             all                                     md5

# Restart PostgreSQL
systemctl restart postgresql
```

---

## 4. Environment Configuration

### Update .env Files

```bash
# Navigate to each project
cd /var/www/project-name/backend/

# Edit .env file
nano .env

# Update database credentials
DB_HOST=localhost
DB_PORT=3306  # or 5432 for PostgreSQL
DB_USER=app_user
DB_PASSWORD=secure_password
DB_NAME=database_name

# Update server-specific settings
PORT=3000
NODE_ENV=production

# Update domain/URLs
FRONTEND_URL=https://yourdomain.com
API_URL=https://api.yourdomain.com
```

### Install Dependencies

```bash
# For each Node.js project
cd /var/www/project-name/backend/
npm install

# For frontend (if applicable)
cd /var/www/project-name/frontend/
npm install
```

### Build Projects

```bash
# For TypeScript/NestJS projects
cd /var/www/project-name/backend/
npm run build

# For Next.js projects
cd /var/www/project-name/frontend/
npm run build
```

---

## 5. Nginx Setup

### Transfer Nginx Configurations

```bash
# From NEW server
scp root@OLD_SERVER_IP:/etc/nginx/sites-available/* /etc/nginx/sites-available/
scp root@OLD_SERVER_IP:/etc/nginx/nginx.conf /etc/nginx/nginx.conf.old
```

### Create/Update Site Configuration

#### Example: Node.js Backend + Static Frontend

```nginx
# /etc/nginx/sites-available/yourdomain.com

# Backend API
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# Frontend Static Files
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    root /var/www/project-name/frontend;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

#### Example: Next.js Frontend

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Enable Site and Test

```bash
# Enable site
ln -s /etc/nginx/sites-available/yourdomain.com /etc/nginx/sites-enabled/

# Test configuration
nginx -t

# Reload Nginx
systemctl reload nginx

# Check status
systemctl status nginx
```

---

## 6. SSL Certificate Migration

### Option 1: Copy Existing Certificates (Temporary)

```bash
# From NEW server - Copy SSL certificates
scp -r root@OLD_SERVER_IP:/etc/letsencrypt/live/ /etc/letsencrypt/
scp -r root@OLD_SERVER_IP:/etc/letsencrypt/archive/ /etc/letsencrypt/
scp root@OLD_SERVER_IP:/etc/letsencrypt/options-ssl-nginx.conf /etc/letsencrypt/
scp root@OLD_SERVER_IP:/etc/letsencrypt/ssl-dhparams.pem /etc/letsencrypt/

# Set proper permissions
chmod -R 755 /etc/letsencrypt/
```

### Option 2: Generate New Certificates (Recommended)

#### Before SSL Setup - Update DNS

**IMPORTANT: Update DNS records BEFORE running certbot**

```bash
# Point all domains to NEW server IP
# Wait for DNS propagation (5-30 minutes)

# Verify DNS update
nslookup yourdomain.com
dig yourdomain.com
```

#### Generate SSL with Certbot

```bash
# Stop Nginx temporarily
systemctl stop nginx

# Generate certificate (standalone mode)
certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Or use webroot method (Nginx running)
certbot certonly --webroot -w /var/www/project-name/frontend -d yourdomain.com -d www.yourdomain.com

# Restart Nginx
systemctl start nginx
```

#### Update Nginx for SSL

```nginx
# Add to /etc/nginx/sites-available/yourdomain.com

server {
    listen 443 ssl;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # ... rest of your location blocks
}

# HTTP to HTTPS redirect
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$host$request_uri;
}
```

```bash
# Test and reload
nginx -t
systemctl reload nginx
```

#### Setup Auto-Renewal

```bash
# Test renewal
certbot renew --dry-run

# Certbot auto-renewal is already set up via systemd timer
systemctl status certbot.timer
```

---

## 7. PM2 Process Management

### Create PM2 Ecosystem Files

#### Backend (Node.js/Express)

```javascript
// /var/www/project-name/backend/ecosystem.config.js

module.exports = {
  apps: [
    {
      name: "project-backend",
      script: "./server.js", // or 'dist/main.js' for TypeScript
      cwd: "/var/www/project-name/backend",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      error_file: "/var/www/project-name/backend/logs/error.log",
      out_file: "/var/www/project-name/backend/logs/out.log",
      log_file: "/var/www/project-name/backend/logs/combined.log",
      time: true,
    },
  ],
};
```

#### Frontend (Next.js)

```javascript
// /var/www/project-name/frontend/ecosystem-frontend.config.js

module.exports = {
  apps: [
    {
      name: "project-frontend",
      script: "npm",
      args: "start",
      cwd: "/var/www/project-name/frontend",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3001,
      },
    },
  ],
};
```

### Start Applications with PM2

```bash
# Start backend
cd /var/www/project-name/backend/
pm2 start ecosystem.config.js

# Start frontend (if applicable)
cd /var/www/project-name/frontend/
pm2 start ecosystem-frontend.config.js

# Check status
pm2 list
pm2 status

# View logs
pm2 logs project-backend
pm2 logs project-frontend

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
pm2 startup systemd
# Run the command it outputs
```

### Useful PM2 Commands

```bash
# Restart application
pm2 restart project-backend

# Stop application
pm2 stop project-backend

# Delete application from PM2
pm2 delete project-backend

# Monitor applications
pm2 monit

# Show application details
pm2 show project-backend

# Clear logs
pm2 flush

# Reload without downtime
pm2 reload project-backend
```

---

## 8. DNS Updates

### Update DNS Records

1. Log into your domain registrar/DNS provider
2. Update A records to point to NEW server IP:
   ```
   yourdomain.com        A    NEW_SERVER_IP
   www.yourdomain.com    A    NEW_SERVER_IP
   api.yourdomain.com    A    NEW_SERVER_IP
   ```
3. Wait for DNS propagation (5-30 minutes, up to 48 hours)

### Verify DNS Propagation

```bash
# Check DNS resolution
nslookup yourdomain.com
dig yourdomain.com

# Check from multiple locations
# Use online tools: whatsmydns.net
```

---

## 9. Testing & Verification

### Checklist

```bash
# 1. Check all services are running
systemctl status nginx
systemctl status mysql
systemctl status postgresql
pm2 status

# 2. Test database connections
mysql -u app_user -p -e "USE database_name; SELECT 1;"
psql -U app_user -d database_name -c "SELECT 1;"

# 3. Test backend endpoints
curl http://localhost:3000/health
curl http://localhost:3000/api/status

# 4. Test website access
curl -I http://yourdomain.com
curl -I https://yourdomain.com

# 5. Check SSL certificate
openssl s_client -connect yourdomain.com:443 -servername yourdomain.com

# 6. Test frontend-backend communication
# Open website in browser and check network tab

# 7. Check logs for errors
pm2 logs
tail -f /var/log/nginx/error.log
journalctl -u nginx -f
```

### Performance Testing

```bash
# Check response times
curl -w "@-" -o /dev/null -s https://yourdomain.com <<'EOF'
    time_namelookup:  %{time_namelookup}\n
       time_connect:  %{time_connect}\n
    time_appconnect:  %{time_appconnect}\n
      time_redirect:  %{time_redirect}\n
   time_pretransfer:  %{time_pretransfer}\n
 time_starttransfer:  %{time_starttransfer}\n
                    ----------\n
         time_total:  %{time_total}\n
EOF
```

---

## 10. Troubleshooting

### Common Issues and Solutions

#### 502 Bad Gateway

```bash
# Check if backend is running
pm2 status
pm2 logs project-backend

# Check backend port
netstat -tulpn | grep :3000

# Restart backend
pm2 restart project-backend

# Check Nginx logs
tail -f /var/log/nginx/error.log
```

#### Database Connection Errors

**PostgreSQL Authentication Failed**

```bash
# Edit pg_hba.conf
nano /etc/postgresql/16/main/pg_hba.conf

# Change from 'peer' to 'md5'
# Before: local   all   all   peer
# After:  local   all   all   md5

# Restart PostgreSQL
systemctl restart postgresql
```

**MySQL Connection Refused**

```bash
# Check MySQL status
systemctl status mysql

# Reset user password
mysql -u root -p
ALTER USER 'app_user'@'localhost' IDENTIFIED BY 'new_password';
FLUSH PRIVILEGES;
```

#### SSL Certificate Issues

**Certificate Not Valid / Mixed Content**

```bash
# Check certificate
certbot certificates

# Renew certificate
certbot renew

# Check Nginx SSL config
nginx -t

# Verify certificate files exist
ls -la /etc/letsencrypt/live/yourdomain.com/
```

**HTTP 01 Challenge Failed**

```bash
# Ensure port 80 is accessible
ufw allow 80/tcp
ufw allow 443/tcp

# Check Nginx is not redirecting HTTP during validation
# Temporarily disable SSL redirect, then re-enable after cert generation
```

#### PM2 Application Won't Start

```bash
# Check logs
pm2 logs project-backend --lines 100

# Check .env file exists
ls -la /var/www/project-name/backend/.env

# Check Node.js version
node --version

# Rebuild dependencies
cd /var/www/project-name/backend/
rm -rf node_modules package-lock.json
npm install

# For TypeScript projects
npm run build

# Start manually to see errors
node server.js
# or
node dist/main.js
```

#### File Permission Issues

```bash
# Fix ownership
chown -R www-data:www-data /var/www/

# Fix permissions
find /var/www/ -type d -exec chmod 755 {} \;
find /var/www/ -type f -exec chmod 644 {} \;

# Make scripts executable
chmod +x /var/www/project-name/backend/server.js
```

#### Frontend API Calls Failing (CORS)

```bash
# Check backend CORS settings in .env or config
CORS_ORIGIN=https://yourdomain.com

# Update frontend API URL
# Search and replace old domain with new domain
cd /var/www/project-name/frontend/
grep -r "old-domain.com" .
find . -type f \( -name "*.js" -o -name "*.html" \) -exec sed -i 's/old-domain\.com/new-domain.com/g' {} +
```

#### Nginx Configuration Errors

```bash
# Test configuration
nginx -t

# Common fixes:
# - Missing semicolons
# - Incorrect file paths
# - Syntax errors in server blocks

# Reload after fixing
systemctl reload nginx
```

---

## Post-Migration Tasks

### Security Hardening

```bash
# Update firewall rules
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable

# Disable root SSH login
nano /etc/ssh/sshd_config
# Set: PermitRootLogin no
systemctl restart sshd

# Setup automatic security updates
apt install unattended-upgrades
dpkg-reconfigure -plow unattended-upgrades
```

### Monitoring Setup

```bash
# Install monitoring tools
npm install -g pm2-logrotate
pm2 install pm2-logrotate

# Setup log rotation for Nginx
nano /etc/logrotate.d/nginx
```

### Backup Strategy

```bash
# Create backup script
nano /root/backup.sh

#!/bin/bash
BACKUP_DIR="/root/backups/$(date +%Y%m%d)"
mkdir -p $BACKUP_DIR

# Backup databases
mysqldump -u root -p --all-databases > $BACKUP_DIR/mysql-backup.sql
sudo -u postgres pg_dumpall > $BACKUP_DIR/postgres-backup.sql

# Backup web files
tar -czf $BACKUP_DIR/www-backup.tar.gz /var/www/

# Backup configurations
tar -czf $BACKUP_DIR/nginx-backup.tar.gz /etc/nginx/
tar -czf $BACKUP_DIR/ssl-backup.tar.gz /etc/letsencrypt/

# Delete backups older than 7 days
find /root/backups/ -type d -mtime +7 -exec rm -rf {} +

# Make executable
chmod +x /root/backup.sh

# Setup cron job (daily at 2 AM)
crontab -e
# Add: 0 2 * * * /root/backup.sh
```

### Decommission Old Server

**Wait at least 1-2 weeks before decommissioning**

1. Monitor new server for stability
2. Verify all features work correctly
3. Ensure all data is migrated
4. Keep old server as backup
5. After confirmation, cancel old server

---

## Migration Checklist

### Pre-Migration

- [ ] Backup all files from old server
- [ ] Backup all databases
- [ ] Document all configurations
- [ ] List all environment variables
- [ ] Note all running processes

### Server Setup

- [ ] Install Node.js
- [ ] Install Nginx
- [ ] Install MySQL/PostgreSQL
- [ ] Install PM2
- [ ] Install Certbot

### Data Transfer

- [ ] Transfer web files
- [ ] Migrate databases
- [ ] Verify data integrity
- [ ] Update .env files
- [ ] Install dependencies
- [ ] Build projects

### Configuration

- [ ] Configure Nginx
- [ ] Setup PM2 processes
- [ ] Configure SSL certificates
- [ ] Update DNS records
- [ ] Configure firewall

### Testing

- [ ] Test database connections
- [ ] Test API endpoints
- [ ] Test frontend access
- [ ] Verify SSL certificates
- [ ] Test all features
- [ ] Check logs for errors

### Finalization

- [ ] Setup monitoring
- [ ] Configure backups
- [ ] Enable auto-updates
- [ ] Document new setup
- [ ] Monitor for 1-2 weeks
- [ ] Decommission old server

---

## Quick Reference Commands

```bash
# System
systemctl status nginx
systemctl status mysql
systemctl status postgresql

# PM2
pm2 list
pm2 logs
pm2 restart all
pm2 save

# Nginx
nginx -t
systemctl reload nginx
tail -f /var/log/nginx/error.log

# Database
mysql -u root -p
sudo -u postgres psql

# SSL
certbot certificates
certbot renew
certbot renew --dry-run

# Networking
netstat -tulpn
ss -tulpn
curl -I http://localhost:3000
nslookup yourdomain.com
```

---

## Support Resources

- **Node.js Docs:** https://nodejs.org/docs/
- **Nginx Docs:** https://nginx.org/en/docs/
- **PM2 Docs:** https://pm2.keymetrics.io/docs/
- **Certbot Docs:** https://certbot.eff.org/docs/
- **MySQL Docs:** https://dev.mysql.com/doc/
- **PostgreSQL Docs:** https://www.postgresql.org/docs/

---

**Document Version:** 1.0  
**Last Updated:** January 25, 2026  
**Based on:** Real VPS-to-VPS Migration Experience
