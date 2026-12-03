# IT Simulation Project

A classroom app for practicing network troubleshooting. It implements 18 Figma frames as 12 screen types, including four ticket detail variants and four simulation variants.

## Run locally

From the project folder, use Python 3.10 or newer and Node.js 22.

On macOS or Linux, start Django in one terminal:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python backend/manage.py migrate
.venv/bin/python backend/manage.py runserver 127.0.0.1:8000
```

Start Vite in a second terminal:

```sh
npm ci
npm run dev
```

On Windows, start Django in PowerShell:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe backend\manage.py migrate
.\.venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000
```

In a second PowerShell window, use `npm.cmd ci` and `npm.cmd run dev`. On every platform, keep both terminals open and visit [the local app](http://127.0.0.1:3000/). Run `migrate` when updating an existing database.

## Classroom demo

1. On **Home**, click **Sign Up** and create a student account. Go to **My Tickets → Create Ticket**, select **Physical cable and link**, and complete the **Create Ticket** form.
2. Run `ipconfig` in the simulation. Open the ticket details to record what you observed and save your notes.
3. Return to troubleshooting, choose **Save Progress**, and click **Save**. Return to **My Tickets**, select the draft, and use **Resume Ticket → Resume Troubleshooting**.
4. Reconnect the simulated Ethernet cable and rerun `ipconfig`. Open **Verify & Resolve**, complete the checklist, write a resolution note, and click **Resolve and Close**.
5. Open **Networking Basics** from Home or a simulation to show the **Devices** and **Models and Commands** lessons.

SQLite stores ticket details, notes, repair state, and command history in `backend/db.sqlite3`. The four scenarios are Network connectivity, DNS resolution, DHCP configuration, and Physical cable and link. Commands return predefined results from Django.
