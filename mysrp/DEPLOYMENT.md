# Carbon Footprint Estimator - Deployment Guide

## 🚀 Quick Deploy Options

### Option 1: GitHub Pages (FREE & Easy)
1. Create a GitHub repository
2. Upload all files (except .vscode folder)
3. Go to Settings → Pages → Source: "main" → Save
4. Your site will be live at: `https://yourusername.github.io/repository-name`

### Option 2: Netlify (FREE & Recommended)
1. Go to [netlify.com](https://netlify.com)
2. Drag & drop the entire project folder
3. Site deploys automatically with HTTPS
4. Get a custom domain if desired

### Option 3: Vercel (FREE)
1. Go to [vercel.com](https://vercel.com)
2. Import from GitHub or upload folder
3. Automatic deployments on every push

## 📁 Files to Deploy (Frontend)
- `index.html` (main entry point)
- `hub.html` (dashboard)
- `results.html` (results page)
- `styles.css` (styling)
- `app-demo.js` (main application logic)
- `hub.js` (dashboard logic)
- `results.js` (results logic)

## 🔧 Backend Deployment (Optional)
For full functionality with database:
- Deploy Java backend to Heroku/AWS
- Use MongoDB Atlas for database
- Update API endpoints in `app.js`

## 🌐 Live Demo
Your app works offline with localStorage, so frontend deployment is all you need for a working demo!

## 📱 Features
- ✅ Responsive design
- ✅ Works on all devices
- ✅ No server required (localStorage)
- ✅ Modern UI with glassmorphism
- ✅ Charts and analytics