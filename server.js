import express from 'express';
import cors from 'cors';
import Stripe from 'stripe';
import { Resend } from 'resend';
import path from 'path';
import { fileURLToPath } from 'url';

// Fix for ES modules to use __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Load environment variables
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const resend = new Resend(process.env.RESEND_API_KEY);

// --- API Routes ---

// 1. Create Checkout (Initial Payment)
app.get('/api/create-checkout', async (req, res) => {
  const { orderId, amount } = req.query;
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: 'Blayde Neon Oasis Delivery' },
          unit_amount: Math.round(Number(amount) * 100),
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `https://your-domain.com/?success=true&orderId=${orderId}`,
      cancel_url: `https://your-domain.com/?cancel=true`,
      metadata: { orderId }
    });
    res.redirect(303, session.url);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Create Tip Link
app.get('/api/create-tip-link', async (req, res) => {
  const { orderId } = req.query;
  try {
    const paymentLink = await stripe.paymentLinks.create({
      line_items: [{ price: 'tip_price_id', quantity: 1 }], // Replace with your actual Stripe Price ID
      metadata: { orderId }
    });
    res.status(200).json({ link: paymentLink.url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Send Tip Email
app.post('/api/send-tip-email', async (req, res) => {
  const { toEmail, customerName, tipLink } = req.body;
  try {
    await resend.emails.send({
      from: 'Blayde Ninja <delivery@your-domain.com>',
      to: [toEmail],
      subject: '🍍 Thanks for the Oasis! Leave a tip for Sandstones?',
      html: `
        <div style="font-family:sans-serif; max-width:500px; border:4px solid #FABF00; padding:20px; background:#fdf6e3;">
          <h2 style="font-family:Bangers; color:#D92B3A;">Hey ${customerName}!</h2>
          <p>100% of your tip goes straight to the Sandstones Retreat youth camp.</p>
          <a href="${tipLink}" style="background:#FABF00; color:#1A1111; padding:12px 24px; font-family:Bangers; font-size:20px; border:3px solid #1A1111; border-radius:40px; text-decoration:none;">👉 CLICK TO TIP</a>
          <p style="font-size:12px; color:#888;">You have 1 hour after delivery to tip.</p>
        </div>
      `
    });
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Serve the React Frontend ---
app.use(express.static(path.join(__dirname, 'dist')));

// Catch-all: Send back React's index.html for any unknown routes (handles React Router)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});