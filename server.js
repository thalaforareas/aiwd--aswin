const express = require("express");
const bodyParser = require("body-parser");
const { MongoClient } = require("mongodb");
const path = require("path");

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname));

const url = "mongodb://127.0.0.1:27017";
const client = new MongoClient(url);

let db;

// Helper function for styled responses
function sendStyledResponse(res, title, message, linkText, linkHref, isError = false) {
    const primaryColor = isError ? "#fb7185" : "#d946ef";
    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Event Nexus | Status</title>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;700&display=swap" rel="stylesheet" />
            <style>
                body {
                    background: #020617;
                    color: #f8fafc;
                    font-family: 'Outfit', sans-serif;
                    height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0;
                }
                .card {
                    background: rgba(15, 23, 42, 0.6);
                    backdrop-filter: blur(20px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    padding: 50px;
                    border-radius: 32px;
                    text-align: center;
                    max-width: 400px;
                    width: 90%;
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
                }
                .icon { font-size: 3rem; margin-bottom: 20px; }
                h2 { margin: 0 0 10px; color: ${primaryColor}; }
                p { color: #94a3b8; line-height: 1.6; margin-bottom: 30px; }
                a {
                    display: inline-block;
                    padding: 14px 28px;
                    background: ${isError ? 'rgba(251, 113, 133, 0.1)' : 'rgba(217, 70, 239, 0.1)'};
                    color: ${primaryColor};
                    text-decoration: none;
                    border-radius: 12px;
                    font-weight: 700;
                    border: 1px solid ${isError ? 'rgba(251, 113, 133, 0.2)' : 'rgba(217, 70, 239, 0.2)'};
                    transition: 0.3s;
                }
                a:hover { background: ${primaryColor}; color: white; }
                .details-box {
                    text-align: left;
                    background: rgba(255,255,255,0.03);
                    padding: 20px;
                    border-radius: 16px;
                    margin-bottom: 30px;
                    border: 1px solid rgba(255,255,255,0.05);
                }
                .detail-item { margin-bottom: 10px; font-size: 0.9rem; }
                .detail-label { color: #64748b; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; display: block; }
            </style>
        </head>
        <body>
            <div class="card">
                <div class="icon">${isError ? '⚠️' : '🎉'}</div>
                <h2>${title}</h2>
                <p>${message}</p>
                <a href="${linkHref}">${linkText}</a>
            </div>
        </body>
        </html>
    `);
}

// Connect MongoDB
client.connect().then(() => {
    db = client.db("eventdb");
    console.log("MongoDB Connected...");
}).catch(err => {
    console.error("MongoDB Connection Error:", err);
});

// Serve Pages
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/admin", (req, res) => {
    res.sendFile(path.join(__dirname, "admin.html"));
});

// Register
app.post("/register", async (req, res) => {
    const { regno, name } = req.body;
    let events = req.body.events;

    if (!events) {
        return sendStyledResponse(res, "Missing Events", "Please select at least one event to participate.", "Try Again", "/", true);
    }

    if (!Array.isArray(events)) {
        events = [events];
    }

    if (events.length > 3) {
        return sendStyledResponse(res, "Too Many Events", "You can only select up to 3 events.", "Modify Selection", "/", true);
    }

    const collection = db.collection("registrations");

    // Check duplicate
    try {
        const existing = await collection.findOne({ regno: regno });
        if (existing) {
            return sendStyledResponse(res, "Already Registered", "This register number is already in our database.", "Go Back", "/", true);
        }

        // Insert
        await collection.insertOne({
            regno: regno,
            name: name,
            events: events
        });

        sendStyledResponse(res, "Success!", `Welcome aboard, <b>${name}</b>! Your registration for ${events.length} event(s) is confirmed.`, "Return Home", "/");
    } catch (err) {
        sendStyledResponse(res, "System Error", "Something went wrong on our end. Please try again later.", "Retry", "/", true);
    }
});

// Search
app.post("/search", async (req, res) => {
    const { regno } = req.body;

    const collection = db.collection("registrations");

    try {
        const user = await collection.findOne({ regno: regno });

        if (!user) {
            return sendStyledResponse(res, "No Record Found", `No registration found for ID: <b>${regno}</b>`, "Search Again", "/admin", true);
        }

        res.send(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>Event Nexus | Details</title>
                <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;700&display=swap" rel="stylesheet" />
                <style>
                    body { background: #020617; color: #f8fafc; font-family: 'Outfit', sans-serif; height: 100vh; display: flex; align-items: center; justify-content: center; margin: 0; }
                    .card { background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(20px); border: 1px solid rgba(255, 255, 255, 0.1); padding: 50px; border-radius: 32px; text-align: center; max-width: 450px; width: 90%; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); }
                    h2 { margin: 0 0 25px; color: #fff; font-size: 1.8rem; }
                    .details-box { text-align: left; background: rgba(255,255,255,0.03); padding: 25px; border-radius: 20px; margin-bottom: 30px; border: 1px solid rgba(255,255,255,0.05); }
                    .detail-item { margin-bottom: 20px; }
                    .detail-item:last-child { margin-bottom: 0; }
                    .detail-label { color: #94a3b8; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 1px; display: block; margin-bottom: 5px; }
                    .detail-value { font-size: 1.1rem; color: #fff; }
                    .badge { display: inline-block; background: rgba(217, 70, 239, 0.1); color: #d946ef; padding: 4px 12px; border-radius: 8px; font-size: 0.85rem; margin-right: 8px; margin-top: 8px; border: 1px solid rgba(217, 70, 239, 0.2); }
                    a { display: inline-block; padding: 14px 28px; background: #fff; color: #020617; text-decoration: none; border-radius: 12px; font-weight: 700; transition: 0.3s; }
                    a:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(255,255,255,0.1); }
                </style>
            </head>
            <body>
                <div class="card">
                    <h2>Registration Info</h2>
                    <div class="details-box">
                        <div class="detail-item">
                            <span class="detail-label">Full Name</span>
                            <span class="detail-value">${user.name}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Register Number</span>
                            <span class="detail-value">${user.regno}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Registered Events</span>
                            <div class="detail-value">
                                ${user.events.map(e => `<span class="badge">${e}</span>`).join("")}
                            </div>
                        </div>
                    </div>
                    <a href="/admin">New Search</a>
                </div>
            </body>
            </html>
        `);
    } catch (err) {
        sendStyledResponse(res, "System Error", "Error fetching data from database.", "Retry", "/admin", true);
    }
});

// Start Server
app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});