// Setup:
// 1. npm install
// 2. Fill in .env with your Gmail + App Password
//    (Gmail → Settings → Security → 2FA → App Passwords)
// 3. node server.js
// 4. Open http://localhost:3000

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Serve index.html at root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// --- ROUTE 1: Track page visits ---
// Stores visit count in memory (resets on server restart)
let visitCount = 0;
app.post('/api/track-visit', (req, res) => {
  visitCount++;
  console.log(`Total visits: ${visitCount}`);
  res.json({ success: true, visits: visitCount });
});

app.get('/api/visits', (req, res) => {
  res.json({ visits: visitCount });
});

// --- ROUTE 2: Register interest form ---
// Stores interested participants in memory array
const interestedUsers = [];
app.post('/api/register-interest', (req, res) => {
  const { name, email, college, track } = req.body;

  if (!name || !email || !college || !track) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid email address'
    });
  }

  const alreadyRegistered = interestedUsers.find(u => u.email === email);
  if (alreadyRegistered) {
    return res.status(409).json({
      success: false,
      message: 'This email is already registered'
    });
  }

  interestedUsers.push({
    name, email, college, track,
    timestamp: new Date().toISOString()
  });

  console.log('New interest registration:', { name, email, college, track });

  // Send confirmation email if SMTP is configured
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    transporter.sendMail({
      from: process.env.SMTP_USER,
      to: email,
      subject: "You're on the Devcation'26 interest list! 🚀",
      html: `
        <div style="background:#0d0b1a;color:#fff;padding:40px;font-family:sans-serif;">
          <h1 style="color:#00FFB2;">DEVCATION'26</h1>
          <p>Hey ${name}! 👋</p>
          <p>You're now on our interest list for the <strong>${track}</strong> track.</p>
          <p>When registration opens officially, head here to register:</p>
          <a href="https://unstop.com/hackathons/devcation-hack-n-solve-iit-delhi-1659241"
             style="background:#00FFB2;color:#000;padding:12px 24px;
                    text-decoration:none;border-radius:8px;display:inline-block;
                    margin-top:16px;font-weight:700;">
            Register on Unstop →
          </a>
          <p style="margin-top:32px;color:#888;font-size:12px;">
            GDG on Campus IGDTUW × IITD
          </p>
        </div>
      `
    }).catch(err => console.log('Email error (non-fatal):', err.message));
  }

  res.json({
    success: true,
    message: `Thanks ${name}! We'll notify you when registration opens.`
  });
});

app.get('/api/registrations', (req, res) => {
  res.json({
    count: interestedUsers.length,
    users: interestedUsers
  });
});

// --- ROUTE 3: Contact/query form ---
const queries = [];
app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({
      success: false,
      message: 'All fields required'
    });
  }

  queries.push({
    name, email, message,
    timestamp: new Date().toISOString()
  });

  console.log('New query from:', name, email);
  res.json({
    success: true,
    message: "Message received! We'll get back to you soon."
  });
});

const PORT = process.env.PORT || 3000;
app.start = () => app.listen(PORT, () => {
  console.log(`
  ██████╗ ███████╗██╗   ██╗ ██████╗ █████╗ ████████╗██╗ ██████╗ ███╗   ██╗
  Devcation'26 server running at http://localhost:${PORT}
  `);
});

app.start();
module.exports = app;
