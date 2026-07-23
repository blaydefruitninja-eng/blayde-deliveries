import Stripe from 'stripe';
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export default async function handler(req, res) {
  const { orderId, amount } = req.query;
  
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { 
            name: 'Blayde Neon Oasis Delivery',
            description: 'Route 66 street food delivered to your truck bay.'
          },
          unit_amount: Math.round(Number(amount) * 100), // Stripe uses cents
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `https://[your-vercel-domain].com/?success=true&orderId=${orderId}`,
      cancel_url: `https://[your-vercel-domain].com/?cancel=true`,
      metadata: { orderId }
    });
    res.redirect(303, session.url);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}