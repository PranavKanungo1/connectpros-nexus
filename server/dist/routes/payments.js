import { Router } from 'express';
import { authRequired } from '../auth.js';
const router = Router();
router.post('/payments/create-order', authRequired, (req, res) => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return res.status(503).json({ error: 'Payments are not configured', required: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'] });
    }
    res.status(501).json({ error: 'Razorpay credentials are present but server order creation has not been implemented' });
});
export default router;
