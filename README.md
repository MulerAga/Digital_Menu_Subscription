# Digital Menu SaaS — Subscription & Invoice Management

A full-stack web application for managing digital menu subscriptions for restaurants and hotels in Ethiopia, with manual payment verification (Bank Transfer & Telebirr).

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express |
| Database | MySQL |
| Frontend | React + Tailwind CSS |
| Auth | JWT |
| File Upload | Multer |
| Cron Jobs | node-cron |

---

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── controllers/       # Business logic
│   │   │   ├── authController.js
│   │   │   ├── subscriptionController.js
│   │   │   ├── paymentController.js
│   │   │   └── adminController.js
│   │   ├── database/
│   │   │   ├── connection.js  # MySQL pool
│   │   │   ├── schema.sql     # Table definitions
│   │   │   └── seed.js        # Sample data
│   │   ├── jobs/
│   │   │   └── subscriptionExpiry.js  # Daily cron
│   │   ├── middleware/
│   │   │   ├── auth.js        # JWT verification
│   │   │   ├── upload.js      # Multer config
│   │   │   └── validate.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── subscriptions.js
│   │   │   ├── payments.js
│   │   │   └── admin.js
│   │   ├── utils/
│   │   │   ├── invoiceGenerator.js
│   │   │   └── emailService.js
│   │   └── server.js
│   ├── uploads/               # Receipt images (auto-created)
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/axios.js       # Axios instance + interceptors
│   │   ├── components/        # Shared UI components
│   │   ├── context/           # Auth context
│   │   ├── pages/
│   │   │   ├── LoginPage.js
│   │   │   ├── RegisterPage.js
│   │   │   ├── DashboardPage.js
│   │   │   ├── PlansPage.js
│   │   │   ├── PaymentPage.js
│   │   │   ├── InvoicesPage.js
│   │   │   └── admin/
│   │   │       ├── AdminDashboard.js
│   │   │       ├── AdminPayments.js
│   │   │       ├── AdminPaymentDetail.js
│   │   │       └── AdminUsers.js
│   │   └── App.js
│   ├── .env
│   └── package.json
│
├── API_DOCUMENTATION.md
└── README.md
```

---

## Setup Instructions

### 1. Database Setup

```sql
-- In MySQL client:
CREATE DATABASE digital_menu_saas;
```

Then run the schema:
```bash
mysql -u root -p digital_menu_saas < backend/src/database/schema.sql
```

### 2. Backend Setup

```bash
cd backend
npm install

# Edit .env with your MySQL credentials
# Then seed the database:
npm run seed

# Start the server:
npm run dev
```

Backend runs on: `http://localhost:5000`

### 3. Frontend Setup

```bash
cd frontend
npm install
npm start
```

Frontend runs on: `http://localhost:3000`

---

## Default Credentials (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@digitalmenu.et | Admin@123 |
| User | abebe@restaurant.et | User@123 |

---

## Subscription Plans

| Plan | Quarterly | Yearly | Branches |
|------|-----------|--------|----------|
| Basic | 300 ETB | 1000 ETB | 1 |
| Advanced | 300 ETB | 1000 ETB | Up to 5 |
| Premium | 300 ETB | 1000 ETB | Unlimited |

---

## Payment Flow

1. User selects a plan and billing cycle
2. System creates subscription with `pending_payment` status
3. User is shown bank/Telebirr payment instructions
4. User transfers money and submits:
   - Transaction reference number
   - Screenshot of receipt
5. Admin reviews in the admin dashboard
6. On **Approve**: subscription becomes `active`, dates are set
7. On **Reject**: user is notified with a reason and can resubmit

---

## API Documentation

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for full endpoint reference.

---

## Environment Variables

### Backend `.env`

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=digital_menu_saas
JWT_SECRET=your_secret_key
BANK_NAME=Commercial Bank of Ethiopia
BANK_ACCOUNT_NUMBER=1000123456789
BANK_ACCOUNT_HOLDER=Digital Menu PLC
TELEBIRR_PHONE=0911234567
```

### Frontend `.env`

```env
REACT_APP_API_URL=http://localhost:5000/api
```
