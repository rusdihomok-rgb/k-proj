
import { supabase } from '../lib/supabase.js';
import { verifySession } from '../lib/atuh.js';

const RUNNERS = [
    'inf.obf.js',
    'bt.obf.js',
    'ksv.obf.js',
    't.obf.js'
];

function validName(name) {
    return typeof name === 'string' &&
        /^[a-zA-Z0-9_-]{1,64}$/.test(name);
}

function validRunner(runner) {
    return RUNNERS.includes(runner);
}

function validData(body) {
    return (
        validName(body.name) &&
        typeof body.exp === 'string' &&
        Number.isFinite(Date.parse(body.exp)) &&
        validRunner(body.runner) &&
        Number.isInteger(Number(body.quota)) &&
        Number(body.quota) >= 0
    );
}

function databaseError(error, operation) {
    console.error(`[TOKET] ${operation} failed:`, {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
    });

    return {
        error: 'Database error',
        code: error.code || 'UNKNOWN'
    };
}

export default async function handler(req, res) {

    if (!verifySession(req)) {
        return res.status(401).json({
            error: 'Unauthorized'
        });
    }

    try {

        // GET: Ambil daftar token
        if (req.method === 'GET') {

            const { data, error } = await supabase
                .from('tokens')
                .select('name,exp,runner,quota')
                .order('name');

            if (error) {
                console.error('[TOKET] GET:', error);
                return res.status(500).json(
                    databaseError(error, 'GET')
                );
            }

            return res.status(200).json({
                success: true,
                runners: RUNNERS,
                tokens: data
            });
        }

        // POST: Tambah token
        if (req.method === 'POST') {

            const body = req.body || {};

            if (!validData(body)) {
                return res.status(400).json({
                    error: 'Data token tidak valid'
                });
            }

            const { error } = await supabase
                .from('tokens')
                .insert({
                    name: body.name.trim(),
                    exp: new Date(body.exp).toISOString(),
                    runner: body.runner,
                    quota: Number(body.quota)
                });

            if (error) {

                console.error('[TOKET] INSERT:', error);

                if (error.code === '23505') {
                    return res.status(409).json({
                        error: 'Token sudah digunakan'
                    });
                }

                return res.status(500).json(
                    databaseError(error, 'INSERT')
                );
            }

            return res.status(201).json({
                success: true
            });
        }

        // PUT: Edit token
        if (req.method === 'PUT') {

            const body = req.body || {};

            if (!validData(body)) {
                return res.status(400).json({
                    error: 'Data token tidak valid'
                });
            }

            const { data, error } = await supabase
                .from('tokens')
                .update({
                    exp: new Date(body.exp).toISOString(),
                    runner: body.runner,
                    quota: Number(body.quota),
                    updated_at: new Date().toISOString()
                })
                .eq('name', body.name)
                .select('name');

            if (error) {
                console.error('[TOKET] UPDATE:', error);
                return res.status(500).json(
                    databaseError(error, 'UPDATE')
                );
            }

            if (!data?.length) {
                return res.status(404).json({
                    error: 'Token tidak ditemukan'
                });
            }

            return res.status(200).json({
                success: true
            });
        }

        // DELETE: Hapus token
        if (req.method === 'DELETE') {

            const name = req.body?.name;

            if (!validName(name)) {
                return res.status(400).json({
                    error: 'Nama token tidak valid'
                });
            }

            const { data, error } = await supabase
                .from('tokens')
                .delete()
                .eq('name', name)
                .select('name');

            if (error) {
                console.error('[TOKET] DELETE:', error);
                return res.status(500).json(
                    databaseError(error, 'DELETE')
                );
            }

            if (!data?.length) {
                return res.status(404).json({
                    error: 'Token tidak ditemukan'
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

        console.error('[TOKET] Unexpected error:', error);

        return res.status(500).json({
            error: 'Server error'
        });
    }
}
