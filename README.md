# Saraha App - Anonymous Messaging API

An anonymous messaging backend inspired by Saraha: users receive messages and image attachments from anyone, signed in or not, without knowing who sent them.

## Features

- **Authentication**: signup/login with JWT access + refresh tokens, Google login, bcrypt hashing
- **Anonymous messages**: send a message (text + image attachments) to any user without revealing the sender; attachments uploaded to Cloudinary
- **Inbox**: a receiver sees their messages; sender identity stays hidden
- **Users**: profile with picture upload
- **Validation & security**: Joi validation, express-rate-limit, nodemailer emails, scheduled jobs (node-schedule)

## Tech stack

Express 5 · JavaScript (ES modules) · MongoDB (Mongoose) · JWT · Cloudinary · Joi · nodemailer

## Project structure

```
src/
  module/
    auth/
    user/
    message/
  middleware/
  model/
  utils/
config/
```

## Getting started

```bash
npm install
npm run start:dev
```

Create `config/local.env`:

```env
PORT=3000
DB_URL=<your MongoDB connection string>
JWT_SECRET=...
JWT_REFRESH_SECRET=...
CLOUD_NAME=<Cloudinary cloud name>
API_KEY=<Cloudinary API key>
API_SECRET=<Cloudinary API secret>
EMAIL=<gmail address>
PASSWORD=<gmail app password>
```
