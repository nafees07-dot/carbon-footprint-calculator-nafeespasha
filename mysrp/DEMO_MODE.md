# Demo Mode - Quick Start Guide

## ✅ What's Ready Now

The app now runs in **DEMO MODE** using browser localStorage. No backend or database required for testing!

### Features Working:
- ✅ **Signup** — Each unique email gets one account
- ✅ **Login** — Access your account with username/password
- ✅ **Dashboard** — Add monthly emissions data
- ✅ **Monthly Calculations** — Submit fuel, travel, electricity data
- ✅ **Results Page** — See CO2 totals with charts and suggestions
- ✅ **Profile** — Track reduction rates and averages
- ✅ **Data persistence** — All data saved locally in browser

---

## 🚀 How to Test

### Step 1: Open the App
1. Open [index.html](index.html) in your browser (or use VS Code Live Server)
2. You'll see the Login/Signup page

### Step 2: Create an Account
1. Click **"Create Account"** tab
2. Step 1:
   - Enter any email: `test@example.com`
   - Enter verification password: `password123`
   - Click **"Verify Email"**
3. Step 2:
   - Username: `testuser`
   - Password: `mypassword`
   - Confirm: `mypassword`
   - Click **"Create Account"**

### Step 3: Add Monthly Data
1. You're now in the **Dashboard**
2. Click **"Calculation"** in the sidebar (default section)
3. Enter values:
   - Fuel Consumption: `50` liters
   - Travel Distance: `500` km
   - Electricity Usage: `200` kWh
   - Month: `January`
   - Year: Auto-filled (2026)
4. Click **"Submit & Calculate"**

### Step 4: View Results
1. The **Results** page shows:
   - Total CO2 emissions with animated counter
   - Monthly and yearly charts
   - Smart suggestions based on highest emission source

### Step 5: Explore More
- Go back to Dashboard and try **Profile** tab
- Try **Dashboard** analytics tab
- Add data for multiple months to see trends
- Logout and login again (data persists!)

---

## 📊 Test Scenarios

### Scenario A: Test Duplicate Prevention
1. Add January 2026 data
2. Try adding January 2026 again
3. → You'll see: **"Data already exists for this month"**

### Scenario B: Test Multiple Months
1. Add data for multiple months (Jan, Feb, Mar)
2. Go to **Dashboard** tab
3. Select different months/years to see charts update
4. Go to **Profile** tab to see reduction rates

### Scenario C: Test Different Emission Sources
1. Add data where **Fuel is highest**:
   - Fuel: `100` L, Travel: `50` km, Electricity: `50` kWh
   - → Results suggest reducing fuel
   
2. Add data where **Electricity is highest**:
   - Fuel: `10` L, Travel: `50` km, Electricity: `500` kWh
   - → Results suggest energy efficiency

---

## 🔄 Clean Data During Testing

To start fresh:

### Clear Browser Storage (Chrome/Firefox):
1. Open DevTools: `F12` or `Ctrl+Shift+I`
2. Go to **Application** tab
3. Find **Local Storage**
4. Delete entries for `carbonUsers` and `carbonEmissions`
5. Refresh the page

Or clear via console:
```javascript
localStorage.removeItem('carbonUsers');
localStorage.removeItem('carbonEmissions');
localStorage.removeItem('carbonResults');
sessionStorage.clear();
```

---

## 🔧 When Ready: Switch to Backend

Once you've installed:
- **MongoDB** (running on `localhost:27017`)
- **Apache Tomcat** (with the compiled WAR deployed)

Simply change one line in `app-demo.js`:

**Line 23:**
```javascript
var useDemo = false;  // Change from true to false
```

This will make all API calls go to your real backend instead of localStorage.

---

## 📋 Backend Setup (Optional For Now)

See [README.md](README.md) for full backend setup with:
- MongoDB installation
- Maven build (`mvn clean package`)
- Tomcat deployment
- Java Servlet API integration

---

## 🐛 Troubleshooting

### "Signup button doesn't work"
- Check browser console (F12) for errors
- Ensure JavaScript is enabled
- Try different email/username

### "Data not showing after refresh"
- Check if localStorage is enabled in browser
- Try in incognito mode (different storage)
- Open DevTools → Application → Local Storage

### "Charts not rendering"
- Chart.js loads from CDN; check internet connection
- Wait 2-3 seconds for data to load
- Ensure you have added data for multiple months

### "Can't login after signing up"
- Username and password are case-sensitive
- localStorage might be cleared (see Clean Data section)
- Try creating a new account

---

## 💾 Data Storage Location

All data stored in browser:
- **Users**: `localStorage.getItem('carbonUsers')`
- **Emissions**: `localStorage.getItem('carbonEmissions')`

This is device-specific and clears on "Clear browsing data" in browser settings.

---

## ✨ Demo Data Examples

Try these values to see different scenarios:

**Copy-paste into form:**
```
Fuel: 120
Travel: 8000
Electricity: 300
```

Or for high electricity emphasis:
```
Fuel: 20
Travel: 500
Electricity: 800
```

---

Enjoy testing! 🎉
