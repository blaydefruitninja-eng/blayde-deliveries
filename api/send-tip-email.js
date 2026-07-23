import { Resend } from 'resend';
const resend = new Resend(process.env.RESEND_API_KEY);

export default async function handler(req, res) {
  // Only allow POST requests for this endpoint
  if (req.method !== 'POST') return res.status(405).end();

  const { toEmail, customerName, tipLink } = req.body;

  try {
    await resend.emails.send({
      from: 'Blayde Ninja <delivery@[your-vercel-domain].com>', // Must verify this domain in Resend
      to: [toEmail],
      subject: '🍍 Thanks for the Oasis! Leave a tip for Sandstones?',
      html: `
        <div style="font-family: sans-serif; max-width: 500px; border:4px solid #FABF00; padding:20px; background:#fdf6e3;">
          <h2 style="font-family:Bangers; color:#D92B3A; letter-spacing:1px;">Hey ${customerName}!</h2>
          <p>Thanks for grabbing some desert fuel from Blayde's Neon Oasis. We hope it kept you awake for those long miles!</p>
          <p style="font-size: 16px; color: #333;">If you loved the food, please consider leaving a tip. <strong>100% of all tips go directly to the Sandstones Retreat youth camp.</strong></p>
          <a href="${tipLink}" style="display: inline-block; margin-top: 16px; background:#FABF00; color:#1A1111; text-decoration:none; padding:12px 24px; font-family:'Bangers'; font-size:20px; border:3px solid #1A1111; border-radius:40px; box-shadow: 4px 4px 0px #1A1111;">
            👉 CLICK TO TIP
          </a>
          <p style="margin-top: 24px; font-size: 12px; color: #888;">You have 1 hour after delivery to leave a tip. If you lost this email, just text us!</p>
        </div>
      `
    });
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}