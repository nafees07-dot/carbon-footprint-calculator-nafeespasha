# Carbon Footprint Estimator

This workspace contains a modern AngularJS frontend and a Java Servlet backend for a Carbon Footprint Estimator application with MongoDB persistence.

## Folder Layout

- `index.html` — Login and signup page
- `hub.html` — Main dashboard page with calculation, profile, and dashboard sections
- `results.html` — Result page with animated total and graphs
- `styles.css` — Shared modern UI styles
- `app.js` — AngularJS controllers and API integration
- `backend/` — Java Servlet project with MongoDB backend

## Backend Files

- `backend/pom.xml` — Maven configuration for WAR deployment
- `backend/src/main/java/com/carbon/db/MongoClientProvider.java`
- `backend/src/main/java/com/carbon/servlets/*.java`
- `backend/src/main/webapp/WEB-INF/web.xml`

## Setup Steps

### 1. Install MongoDB

1. Download MongoDB Community Server for Windows.
2. Start the MongoDB service or run `mongod --dbpath "C:\data\db"`.
3. Confirm MongoDB is available at `mongodb://localhost:27017`.

### 2. Install Apache Tomcat

1. Download Apache Tomcat 9 or 10.
2. Extract Tomcat, then open the `bin` folder and run `startup.bat`.
3. Confirm Tomcat is running at `http://localhost:8080`.

### 3. Build the Java Backend

1. Open a terminal in `backend/`.
2. Run:
   ```powershell
   mvn clean package
   ```
3. Deploy the generated WAR file from `backend/target` to Tomcat's `webapps` folder.

### 4. Deploy the Frontend

The frontend files in the workspace can be served from the same Tomcat webapp root as the backend API.

Option A: Copy the frontend files into the deployed webapp folder.

Option B: Place the frontend assets under `backend/src/main/webapp/` before building the WAR.

### 5. Run the Application

1. Make sure MongoDB and Tomcat are running.
2. Open `http://localhost:8080/` or the deployed app URL.
3. Create an account, login, submit monthly data, then view the results page.

## Notes

- The app prevents duplicate month/year entries.
- New users start with empty dashboard and zero profile reduction.
- The backend stores users in `users` and emissions in `emissions` collections.
- The API endpoints are:
  - `/register`
  - `/login`
  - `/saveEmission`
  - `/checkDuplicate`
  - `/getUserData`
  - `/getMonthlyData`
  - `/getYearlyData`

If you want, I can also copy the frontend files into the backend webapp path so the project is fully deployable as a single WAR.
