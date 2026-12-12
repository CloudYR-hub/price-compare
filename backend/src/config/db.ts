import path from 'node:path';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const pool = new Pool({
    user: process.env.POSTGRES_USER,
    host: process.env.POSTGRES_HOST,
    database: process.env.POSTGRES_DB,
    password: process.env.POSTGRES_PASSWORD,
    port: Number(process.env.POSTGRES_PORT  ),
});
async function verifyConnection(): Promise<void>{
    try{
        const client = await pool.connect();
        console.log("Connected to PostgresSQL database");
        client.release();
    } catch(error){
        console.error('Error connecting to the database', error);
    }
}

verifyConnection();

export default pool;