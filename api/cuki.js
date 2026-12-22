
import { supabase } from '../lib/supabase.js';
import { setSession } from '../lib/atuh.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  try {
    const { username, password } = req.body || {};

    if (
      !process.env.ADMIN_USERNAME ||
      !process.env.ADMIN_PASSWORD ||
      username !== process.env.ADMIN_USERNAME ||
      password !== process.env.ADMIN_PASSWORD
    ) {
      return res.status(401).json({
        success: false,
        error: 'Login gagal'
      });
    }

    const { data, error } = await supabase
      .from('tokens')
      .select('name,exp,runner,quota')
      .order('name');

    if (error) throw error;

    setSession(res);

    return res.status(200).json({
      success: true,
      tokens: data
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'Server error'
    });
  }
}
