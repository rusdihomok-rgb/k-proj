
import { supabase } from '../lib/supabase.js';
import { verifySession } from '../lib/atuh.js';

function validUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' &&
      u.hostname === 'raw.githubusercontent.com';
  } catch {
    return false;
  }
}

function validToken(body) {
  return (
    typeof body.name === 'string' &&
    /^[a-zA-Z0-9_-]{1,64}$/.test(body.name) &&
    typeof body.exp === 'string' &&
    Number.isFinite(Date.parse(body.exp)) &&
    typeof body.url === 'string' &&
    validUrl(body.url) &&
    Number.isInteger(body.quota) &&
    body.quota >= 0
  );
}

export default async function handler(req, res) {
  if (!verifySession(req)) {
    return res.status(401).json({
      error: 'Unauthorized'
    });
  }

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('tokens')
        .select('name,exp,url,quota')
        .order('name');

      if (error) throw error;

      return res.status(200).json({
        success: true,
        tokens: data
      });
    }

    if (req.method === 'POST') {
      const body = req.body || {};

      if (!validToken(body)) {
        return res.status(400).json({
          error: 'Invalid token data'
        });
      }

      const { error } = await supabase
        .from('tokens')
        .insert({
          name: body.name,
          exp: new Date(body.exp).toISOString(),
          url: body.url,
          quota: body.quota
        });

      if (error) {
        return res.status(
          error.code === '23505' ? 409 : 500
        ).json({
          error: error.code === '23505'
            ? 'Token already exists'
            : 'Database error'
        });
      }

      return res.status(201).json({
        success: true
      });
    }

    if (req.method === 'PUT') {
      const body = req.body || {};

      if (!validToken(body)) {
        return res.status(400).json({
          error: 'Invalid token data'
        });
      }

      const { data, error } = await supabase
        .from('tokens')
        .update({
          exp: new Date(body.exp).toISOString(),
          url: body.url,
          quota: body.quota,
          updated_at: new Date().toISOString()
        })
        .eq('name', body.name)
        .select('name');

      if (error) throw error;

      if (!data.length) {
        return res.status(404).json({
          error: 'Token not found'
        });
      }

      return res.status(200).json({
        success: true
      });
    }

    if (req.method === 'DELETE') {
      const name = req.body?.name;

      if (
        typeof name !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,64}$/.test(name)
      ) {
        return res.status(400).json({
          error: 'Invalid token name'
        });
      }

      const { data, error } = await supabase
        .from('tokens')
        .delete()
        .eq('name', name)
        .select('name');

      if (error) throw error;

      if (!data.length) {
        return res.status(404).json({
          error: 'Token not found'
        });
      }

      return res.status(200).json({
        success: true
      });
    }

    res.setHeader('Allow', 'GET, POST, PUT, DELETE');

    return res.status(405).json({
      error: 'Method not allowed'
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'Server error'
    });
  }
}
