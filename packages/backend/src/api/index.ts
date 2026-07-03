import { Hono } from 'hono';
import type { AppContext } from '../types';
import auth from './v1/auth.route';
import images from './v1/images.route';
import settings from './v1/settings.route';
import users from './v1/users.route';
import exportRouter from './v1/export.route';

const api = new Hono<AppContext>();

api.route('/v1/auth', auth);
api.route('/v1/images', images);
api.route('/v1/settings', settings);
api.route('/v1/users', users);
api.route('/v1/export', exportRouter);

export default api;
