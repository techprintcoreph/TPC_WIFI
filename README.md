# PISO WiFi Vendo System - Deployment Package

## 🚀 Ready to Deploy!

This folder contains all the essential files needed to deploy your PISO WiFi Vendo system to any hosting platform.

## 📁 Files Included

### Core Application Files
- `package.json` - Node.js dependencies and scripts
- `vercel.json` - Vercel deployment configuration
- `LICENSE` - MIT License (2025)
- `README.md` - Project documentation

### Backend Files
- `api/index.js` - Main serverless function (Vercel)
- `database-vercel.js` - Database system for serverless environments

### Frontend Files
- `public/index.html` - User portal (black/red theme)
- `public/admin.html` - Admin panel
- `public/styles.css` - User portal styles
- `public/admin-styles.css` - Admin panel styles
- `public/script.js` - User portal JavaScript
- `public/admin-script.js` - Admin panel JavaScript

## 🌐 Deployment Options

### 1. Vercel (Recommended)
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variables
vercel env add ADMIN_TOKEN
vercel env add NODE_ENV
```

### 2. Netlify
- Drag and drop this folder to Netlify
- Set build command: `npm install`
- Set publish directory: `public`

### 3. GitHub Pages
- Push to GitHub repository
- Enable GitHub Pages in repository settings

### 4. Any Node.js Hosting
- Upload all files to your hosting provider
- Run `npm install`
- Start with `npm start`

## 🔧 Environment Variables

Set these environment variables in your hosting platform:

- `ADMIN_TOKEN` - Admin authentication token (default: admin123)
- `NODE_ENV` - Set to `production`

## 🔑 Default Credentials

- **Admin Token**: `admin123`
- **Sample Codes**: `ABC12345`, `XYZ67890`, `TEST1234`

## ⚡ Quick Start

1. **Upload** all files to your hosting platform
2. **Install** dependencies: `npm install`
3. **Set** environment variables
4. **Deploy** and access your WiFi vendo system!

## 📊 Features

- ✅ 8-character access codes
- ✅ 24-hour validity per code
- ✅ 2-device limit per code
- ✅ Black and red interface theme
- ✅ Real-time validation
- ✅ Admin management panel
- ✅ Device tracking
- ✅ Usage logs

## 🎯 Access URLs

After deployment:
- **User Portal**: `https://your-domain.com`
- **Admin Panel**: `https://your-domain.com/admin`
- **API**: `https://your-domain.com/api/admin/stats`

## 📄 License

MIT License - Free to use, modify, and distribute.

Copyright (c) 2025 PISO WiFi Vendo System

---

**Ready to deploy your WiFi access system!** 🚀