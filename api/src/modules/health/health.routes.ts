import {Router} from 'express';
import * as healthController from './health.controller.ts';

const router = Router();

router.get('/', healthController.healthCheck);
router.get('/live', healthController.healthCheck);
router.get('/ready', healthController.ready);

export default router;
