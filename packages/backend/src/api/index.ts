import { Hono } from 'hono';
import type { AppContext } from '../types';
import auth from './v1/auth.route';
import images from './v1/images.route';
import settings from './v1/settings.route';

const api = new Hono<AppContext>();

api.route('/v1/auth', auth);
api.route('/v1/images', images);
api.route('/v1/settings', settings);

export default api;
