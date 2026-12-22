
import { supabase } from '../lib/supabase.js';

export default async function handler(req, res) {
  // CORS untuk loader dari website lain
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type'
  );
  res.setHeader('Cache-Control', 'no-store');

  // Tangani preflight browser
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      valid: false,
      error: 'Method not allowed'
    });
  }

  try {
    const token = req.body?.token;

    if (
      typeof token !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,64}$/.test(token)
    ) {
      return res.status(400).json({
        valid: false,
        error: 'Invalid token'
      });
    }

    const { data, error } = await supabase.rpc(
      'consume_token',
      { p_name: token }
    );

    if (error) {
      console.error('Supabase error:', error);

      return res.status(500).json({
        valid: false,
        error: 'Database error'
      });
    }

    if (!data || !data.valid) {
      return res.status(403).json({
        valid: false,
        error: data?.error || 'Token invalid'
      });
    }

    return res.status(200).json(data);

  } catch (error) {
    console.error('Validation error:', error);

    return res.status(500).json({
      valid: false,
      error: 'Server error'
    });
  }
}
