
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { supabase } from '../lib/supabase.js';

const RUNNERS = [
    'inf.obf.js',
    'bt.obf.js',
    'ksv.obf.js',
    't.obf.js'
];

export default async function handler(req, res) {

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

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
                error: 'Format token tidak valid'
            });
        }

        const { data, error } = await supabase.rpc(
            'consume_token',
            {
                p_name: token
            }
        );

        if (error) {
            console.error('Database error:', error);

            return res.status(500).json({
                valid: false,
                error: 'Validasi database gagal'
            });
        }

        if (!data?.valid) {
            return res.status(403).json({
                valid: false,
                error: data?.error || 'Token tidak valid'
            });
        }

        const runner = data.runner;

        if (!RUNNERS.includes(runner)) {
            return res.status(500).json({
                valid: false,
                error: 'Runner tidak diizinkan'
            });
        }

        const runnerPath = fileURLToPath(
            new URL(
                `../private/runner/${runner}`,
                import.meta.url
            )
        );

        const source = await readFile(
            runnerPath,
            'utf8'
        );

        res.setHeader(
            'Content-Type',
            'text/plain; charset=utf-8'
        );

        return res.status(200).send(source);

    } catch (error) {

        console.error('Runner error:', error);

        return res.status(500).json({
            valid: false,
            error: 'Gagal mengambil source runner'
        });
    }
}
