import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { tokenTracker, checkDailyTokenLimit } from '../middleware/tokenTracker';
import { chatHandler, chatStreamHandler, usageHandler } from '../controllers/chat.controller';

const router = Router();

router.use(authMiddleware);
router.use(tokenTracker);

router.post('/chat', checkDailyTokenLimit, chatHandler);
router.post('/chat/stream', checkDailyTokenLimit, chatStreamHandler);
router.get('/usage', usageHandler);

export default router;
