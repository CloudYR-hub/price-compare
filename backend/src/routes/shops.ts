import express, {type Request, type Response} from 'express'
import pool from '../config/db'

const router = express.Router();

router.get('/', async (req: Request, res: Response)=>{
    const result = await pool.query('SELECT * FROM shops');
    res.json(result.rows);
})
export default router;