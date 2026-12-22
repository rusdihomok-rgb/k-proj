
import { supabase } from "../lib/supabase.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ valid: false });
  }

  try {
    const token = req.body?.token;

    if (
      typeof token !== "string" ||
      !/^[a-zA-Z0-9_-]{1,64}$/.test(token)
    ) {
      return res.status(400).json({ valid: false });
    }

    const { data, error } = await supabase.rpc(
      "consume_token",
      { p_name: token }
    );

    if (error) {
      console.error(error);
      return res.status(500).json({ valid: false });
    }

    if (!data?.valid) {
      return res.status(403).json({
        valid: false,
        error: data?.error
      });
    }

    return res.status(200).json({
      valid: true,
      exp: data.exp,
      remaining: data.remaining,
      script_url:
        `https://k-proj.vercel.app/cukikopendo/toket.js?file=${encodeURIComponent(data.script)}`
    });

  } catch {
    return res.status(500).json({ valid: false });
  }
}
