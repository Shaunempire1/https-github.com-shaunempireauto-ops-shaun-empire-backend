# Shaun Empire Global - Backend Server

Production-ready Node.js/Express backend for handling webhooks, payment processing, email delivery, and transaction logging for Shaun Empire Global.

## Features

- ✅ **Payment Webhook Handlers**: PayPal, Stripe, Gumroad, Ko-fi
- ✅ **Email Integration**: Automated order confirmations via Gmail SMTP
- ✅ **Transaction Logging**: Secure logging of all payment events
- ✅ **Error Handling**: Comprehensive error logging and recovery
- ✅ **GDPR Compliant**: Secure handling of customer data
- ✅ **Production Ready**: Optimized for live deployment

## Installation

1. Clone the repository:
```bash
git clone https://github.com/shaunempireauto-ops/shaun-empire-backend.git
cd shaun-empire-backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your actual API keys and credentials
```

## Environment Variables

Required environment variables (see `.env.example`):

- `PRIMARY_EMAIL`: Main business email
- `GMAIL_USER`: Gmail account for sending emails
- `GMAIL_APP_PASSWORD`: Gmail app-specific password
- `PAYPAL_EMAIL`: PayPal business account email
- `PAYPAL_CLIENT_ID`: PayPal API client ID
- `PAYPAL_CLIENT_SECRET`: PayPal API client secret
- `STRIPE_SECRET_KEY`: Stripe live secret key
- `GUMROAD_ACCESS_TOKEN`: Gumroad API access token
- `KOFI_VERIFICATION_TOKEN`: Ko-fi webhook verification token
- `PORT`: Server port (default: 3000)

## Running the Server

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

## Webhook Endpoints

### PayPal
- **URL**: `POST /manus/paypal`
- **Purpose**: Handles PayPal payment notifications
- **Expected Fields**: `payer_email`, `mc_gross`, `txn_id`

### Stripe
- **URL**: `POST /manus/stripe`
- **Purpose**: Handles Stripe payment events
- **Expected Fields**: `type`, `data.object.customer_email`, `data.object.amount`

### Gumroad
- **URL**: `POST /manus/gumroad`
- **Purpose**: Handles Gumroad purchase notifications
- **Expected Fields**: `email`, `product_name`, `price`

### Ko-fi
- **URL**: `POST /manus/kofi`
- **Purpose**: Handles Ko-fi support notifications
- **Expected Fields**: `email`, `amount`, `message`

### PayPal IPN (Legacy)
- **URL**: `POST /ipn/listener`
- **Purpose**: Legacy PayPal IPN endpoint
- **Expected Fields**: `payer_email`, `mc_gross`, `payment_status`

## Health Check Endpoints

### Server Status
- **URL**: `GET /`
- **Response**: JSON with service status

### Health Check
- **URL**: `GET /status`
- **Response**: JSON with uptime and timestamp

### View Logs
- **URL**: `GET /logs/:logfile`
- **Allowed Files**: `transactions.log`, `email_sent.log`, `webhooks_paypal.log`, `webhooks_stripe.log`
- **Response**: Last 100 lines of the requested log file

## Logging

All events are logged to the `logs/` directory:

- `transactions.log`: All successful transactions
- `email_sent.log`: All sent emails
- `webhooks_paypal.log`: PayPal webhook events
- `webhooks_stripe.log`: Stripe webhook events
- `webhooks_gumroad.log`: Gumroad webhook events
- `webhooks_kofi.log`: Ko-fi webhook events
- `email_errors.log`: Email delivery failures
- `errors.log`: Server errors

## Deployment

### Option 1: Render
1. Push code to GitHub
2. Connect repository to Render
3. Set environment variables in Render dashboard
4. Deploy

### Option 2: Heroku
1. Install Heroku CLI
2. Create a Procfile: `web: npm start`
3. Deploy: `heroku create && git push heroku main`
4. Set environment variables: `heroku config:set KEY=value`

### Option 3: Railway
1. Connect GitHub repository to Railway
2. Set environment variables in Railway dashboard
3. Deploy automatically on push

## Security Considerations

- ✅ All API keys stored in environment variables (never in code)
- ✅ Email credentials secured via Gmail app passwords
- ✅ Webhook signature verification (can be enhanced)
- ✅ HTTPS enforced in production
- ✅ Error messages don't expose sensitive data
- ✅ Log files contain no plaintext passwords

## Testing

To test webhook endpoints locally:

```bash
# Test PayPal webhook
curl -X POST http://localhost:3000/manus/paypal \
  -H "Content-Type: application/json" \
  -d '{"payer_email":"test@example.com","mc_gross":"1.00","txn_id":"TEST123"}'

# Test Stripe webhook
curl -X POST http://localhost:3000/manus/stripe \
  -H "Content-Type: application/json" \
  -d '{"type":"payment_intent.succeeded","data":{"object":{"customer_email":"test@example.com","amount":100}}}'
```

## Support

For issues or questions, contact: siwftmailpor5@gmail.com

## License

MIT License - See LICENSE file for details

---

**Shaun Empire Global Backend** | Production Ready | GDPR Compliant | Fully Automated

