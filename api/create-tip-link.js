import Stripe from 'stripe';
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export default async function handler(req, res) {
  const { orderId } = req.query;
  
  try {
    const paymentLink = await stripe.paymentLinks.create({
      line_items: [
        {
          price: 'tip_price_id', // REPLACE THIS with the actual Price ID from his Stripe dashboard
          quantity: 1,
        },
      ],
      metadata: { orderId }
    });
    res.status(200).json({ link: paymentLink.url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}