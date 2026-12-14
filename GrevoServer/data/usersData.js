import fs from 'node:fs';
import pkg from 'pg';
import dotenv from 'dotenv';
dotenv.config();
const { Pool } = pkg;

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASS,
    port: process.env.DB_PORT,
    // Supabase signs its server certificates with its own root CA, which Node doesn't trust
    // by default. Passing it here lets Node verify the certificate and hostname (verify-full).
    ssl: {
        ca: fs.readFileSync(new URL('../certs/prod-ca-2021.crt', import.meta.url), 'utf8')
    }
});

export async function getUser(email) {
    const res = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return res.rows[0];
}

export async function getUserById(userId) {
    const res = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
    return res.rows[0];
}

export async function addUser(email, password) {
    await pool.query(
        'INSERT INTO users (email, password) VALUES ($1, $2)',
        [email, password]
    );
}

export async function getCart(userId) {
    try {
        const res = await pool.query('SELECT items FROM cart WHERE user_id = $1', [userId]);
        const raw = res.rows[0]?.items;

        console.log("RAW DB CART:", raw);

        if (!raw) return [];

        return typeof raw === "string" ? JSON.parse(raw) : raw;

    } catch (err) {
        console.error("ERROR IN getCart:", err);
        throw err;
    }
}

export async function updateCart(userId, items) {
    const itemsJson = JSON.stringify(items);
    await pool.query(
        `INSERT INTO cart (user_id, items) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET items = $2`,
        [userId, itemsJson]
    );
}

export async function getOrderHistory(userId) {
    const res = await pool.query('SELECT orders FROM order_history WHERE user_id = $1', [userId]);
    return res.rows[0]?.orders || [];
}

export async function addOrder(userId, order) {
    const currentOrdersRes = await pool.query(
        'SELECT orders FROM order_history WHERE user_id = $1',
        [userId]
    );

    let currentOrders = currentOrdersRes.rows[0]?.orders;

    if (!currentOrders) {
        currentOrders = [];
    }

    if (typeof currentOrders === "string") {
        currentOrders = JSON.parse(currentOrders);
    }

    const updatedOrders = [...currentOrders, order];

    await pool.query(
        `INSERT INTO order_history (user_id, orders) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET orders = $2`,
        [userId, JSON.stringify(updatedOrders)]
    );
}


export async function getReservationsByDate(date) {
    try {
        const res = await pool.query(
            'SELECT table_id, time, duration FROM reservations WHERE date = $1', 
            [date]
        );
        return res.rows;
    } catch (err) {
        console.error("ERROR IN getReservationsByDate:", err);
        throw err;
    }
}

export async function addReservation(userId, tableId, date, time, duration, guests) {
    try {
        await pool.query(
            'INSERT INTO reservations (user_id, table_id, date, time, duration, guests) VALUES ($1, $2, $3, $4, $5, $6)',
            [userId, tableId, date, time, duration, guests]
        );
    } catch (err) {
        console.error("ERROR IN addReservation:", err);
        if (err.code === '23505') { 
            throw new Error("Table is already booked for this time.");
        }
        throw err;
    }
}