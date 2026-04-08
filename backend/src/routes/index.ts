import { Router } from 'express';
import { authRouter } from './auth';
import { candidateRouter } from './candidate';
import { employerRouter } from './employer';
import { challengeRouter } from './challenge';
import { adminRouter } from './admin';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'recruitment-api' });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/candidate', candidateRouter);
apiRouter.use('/employer', employerRouter);
apiRouter.use('/challenges', challengeRouter);
apiRouter.use('/admin', adminRouter);
