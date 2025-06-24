# My Eleventh Assignment - Server

This is the **server-side (backend)** of the "My Eleventh Assignment" project, built with **Node.js**, **Express**, and **MongoDB**. It provides APIs to manage volunteer need posts, user applications, and secure routes using **JWT**.

---

## 🌐 Live Server URL

🔗 

---

## 📌 Project Purpose

This server:
- Stores and serves volunteer post data
- Handles volunteer application submissions and deletions
- Verifies users with Firebase Auth and JWT
- Protects specific routes based on authorization
- Interacts with MongoDB database to store user data

---

## 🚀 Features

- 🧾 RESTful APIs for:
  - All Volunteer Posts
  - Add New Post
  - Update/Delete Own Post
  - Apply as Volunteer
- 🔐 JWT token generation and verification
- 🔒 Firebase Admin SDK integration to verify Firebase tokens
- 📁 MongoDB collections:
  - `volunteerPosts`
  - `volunteerRequests`
- 🌐 CORS-enabled
- 🧪 Environment-based secure credentials using `.env`

---

## 🛠 Tech Stack

- Node.js
- Express.js
- MongoDB (with native driver or Mongoose)
- Firebase Admin SDK (for auth token verification)
- JWT (JSON Web Token)
- CORS
- Dotenv

---

## 📦 NPM Packages Used

```bash
npm install express
npm install cors
npm install dotenv
npm install jsonwebtoken
npm install firebase-admin
npm install mongodb
