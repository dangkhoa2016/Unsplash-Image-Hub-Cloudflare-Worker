import { Hono } from 'hono';
import type { AppContext } from '../types';
import auth from './v1/auth.route';

const api = new Hono<AppContext>();

api.route('/v1/auth', auth);

export default api;
