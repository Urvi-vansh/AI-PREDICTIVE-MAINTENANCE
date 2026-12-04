# IndustrialCare — AI Predictive Maintenance System

An industrial predictive maintenance platform combining a **Python RandomForest ML inference server** with a **React + Vite frontend** for real-time machine telemetry monitoring, failure risk prediction, and automated department-level maintenance dispatch.

---

## Tech Stack

### Frontend
- **Framework:** React `^19.2.8` with Vite `^8.3.0`
- **Icons:** `lucide-react`
- **Linter:** `oxlint`
- **Styling:** Custom CSS design system (`src/styles/variables.css`, `src/styles/components.css`)
- **Persistence:** Client-side state in `src/App.jsx` synced with `localStorage`

### Machine Learning & Backend
- **Language:** Python 3 (`http.server`)
- **Libraries:** `joblib`, `numpy`, `scikit-learn` (with `imblearn` unpickling compatibility stubs built into `server/inference_server.py`)
- **Model Artifacts:**
  - `predictive_maintenance_model.pkl` — Trained `RandomForestClassifier` (wrapped in an `imblearn` pipeline)
  - `predictive_maintenance_features.pkl` — Canonical 12-feature list

---

## Machine Learning Model Details

### 1. Input Features (12 Required Features)
The inference server expects a JSON payload containing these exact 12 numerical features:

| Feature | Description |
| :--- | :--- |
| `x`, `y`, `z` | 3-axis accelerometer readings |
| `vibration_magnitude` | Overall vibration magnitude |
| `vibration_mean` | Rolling mean vibration |
| `vibration_std` | Vibration standard deviation |
| `vibration_peak` | Peak vibration amplitude |
| `vibration_anomaly` | Binary vibration anomaly flag (`0` or `1`) |
| `rpm` | Spindle / motor rotational speed (RPM) |
| `current` | Raw motor current draw (A) |
| `current_abs` | Absolute current magnitude (A) |
| `temperature` | Operating casing temperature (°C) |

### 2. Inference Server (`server/inference_server.py`)
- Runs an HTTP server on `http://127.0.0.1:5000` (configurable via `PORT` environment variable) with CORS and health-check support.
- Vite proxies `/api/*` requests to `http://127.0.0.1:5000` via `vite.config.js`.
- **Outputs:**
  - `prediction` (`0` = `Normal`, `1` = `Failure Predicted`)
  - `failure_probability` & `normal_probability`
  - `risk_percentage` (`failure_probability * 100`)
  - `model_version` & `features_used`

### 3. Local Fallback Engine (`src/services/simulationService.js`)
- `runModelInference(features)` attempts `/api/predict` and `http://127.0.0.1:5000/api/predict`.
- If the Python backend is not running, it seamlessly falls back to `evaluateModelLocally(features)`, which evaluates vibration, peak vibration, temperature, RPM stall, and current surge factors to produce compatible `prediction` and `riskPercentage` outputs.

---

## Frontend Architecture & Features

### Project Structure
```text
├── server/
│   └── inference_server.py          # Python HTTP ML inference server (port 5000)
├── predictive_maintenance_model.pkl # Trained RandomForestClassifier model
├── predictive_maintenance_features.pkl
├── vite.config.js                   # Vite config + /api proxy to 127.0.0.1:5000
├── package.json
└── src/
    ├── App.jsx                      # Central state, localStorage sync, auto-dispatch & handlers
    ├── config/permissions.js        # RBAC roles, tab permissions, sector/dept filters
    ├── services/simulationService.js# ML API client, local fallback, ESP32 telemetry simulator
    ├── mockData/
    │   ├── defaultMachines.js       # 40 machines (SEC1M1–SEC4M10 across 4 sectors)
    │   ├── defaultUsers.js          # Personnel directory & role definitions
    │   ├── defaultWorkOrders.js     # Maintenance requests dataset
    │   └── defaultAlerts.js         # Alerts dataset
    ├── styles/
    │   ├── variables.css            # Color palette, status tokens, layout dimensions
    │   └── components.css           # Sidebar, header, machine cards, tables, modals
    └── components/
        ├── common/
        │   ├── Sidebar.jsx          # Role-filtered navigation (Sectors, Departments, Users, Reports)
        │   ├── Header.jsx           # Notifications drawer & user profile menu
        │   ├── AssetDetailsModal.jsx# Telemetry, AI prediction summary, & ESP32 simulation tabs
        │   ├── MachineSimulationDashboard.jsx # Low / Medium / High real-time simulation controls
        │   └── Badge.jsx            # Status badges (Low/Solved, Medium/Pending, High, Offline)
        ├── views/
        │   ├── LoginView.jsx        # Role-based sign-in & registration
        │   ├── SectorsView.jsx      # 4-sector overview & 10-machine color-coded bay grids
        │   ├── DepartmentsView.jsx  # Mechanical & Electrical command center, requests, & roster
        │   ├── UsersManagementView.jsx
        │   └── ReportsView.jsx      # Machine Status Summary & CSV fleet export
        ├── forms/
        │   ├── AddMachineModal.jsx
        │   ├── EditMachineModal.jsx # Machine ID, Sector, Department, Location, Status, Health Score
        │   └── WorkOrderFormModal.jsx
        └── modals/
            └── AssignTechnicianModal.jsx
```

### Role-Based Access Control (9 Roles)
Defined in `src/config/permissions.js`:
- **System Administrator** (`admin@industrialcare.plant`) — Full access across all sectors, departments, users, and reports.
- **Sector Heads 1–4** (`head_sector1..4@industrialcare.plant`) — Manage their assigned sector, inspect machines, view request status, and manually resend unsolved requests.
- **Department Heads** (`head_mech@industrialcare.plant`, `head_elec@industrialcare.plant`) — Receive maintenance requests for their department, assign technicians, and approve department technicians.
- **Technicians** (`tech_mech@industrialcare.plant`, `tech_elec@industrialcare.plant`) — View assigned department requests and mark completed work as **Solved**.

> **Login note:** `LoginView.jsx` uses a mock sign-in — select a role from the dropdown, enter any valid email containing `@` (or one of the preset emails above), and enter any password with at least 4 characters.

### Automated High-Risk Maintenance Workflow
1. **Live Telemetry & Risk Color Coding:**
   - Machines in **Sectors** are color-coded by risk/status: **Green** (`Low`), **Yellow** (`Medium`), **Red** (`High`), and **Neutral** (`Offline`).
2. **Automatic Department Routing (No User Interaction):**
   - When a machine reaches **High** risk in `handleUpdateSimulationState` (`src/App.jsx`), a `Pending` maintenance request is automatically created (without duplicates for open requests):
     - **Mechanical Department** (`101, 102, ...`): triggered by temperature, vibration (`> 2.5 mm/s`), or RPM (`< 1200` or `> 2400`) readings.
     - **Electrical Department** (`201, 202, ...`): triggered by temperature and current (`|current| > 15.5 A`) readings.
3. **Technician Assignment & Resolution:**
   - **Department Head** assigns a technician in **Departments → Maintenance Requests**.
   - **Technician** clicks **Mark as Solved**, updating status from `Pending` to `Solved`.
   - Status updates (`Pending` / `Solved`) are visible to the **Department Head**, **Admin**, and **Sector Head**.
4. **Manual Resend:**
   - If a request has not been solved, **Admin** or the **Sector Head** can click **Resend Request** to manually re-dispatch it to the department.

---

## How to Run

### 1. Start the Python ML Inference Server
```powershell
pip install joblib numpy scikit-learn
python server/inference_server.py
```
The server starts on `http://127.0.0.1:5000`.

### 2. Start the Frontend Dev Server
In a second terminal at the project root:
```powershell
npm install
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Available NPM Scripts
- `npm run dev` — Start Vite development server with HMR and `/api` proxy
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally
- `npm run lint` — Run `oxlint` across the codebase
