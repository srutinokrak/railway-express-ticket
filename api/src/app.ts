import express, { type Express, type Request, type Response } from 'express';
import { toNodeHandler } from 'better-auth/node';

import { auth } from './lib/auth.ts';
import router from './routes/index.ts';

const app: Express = express();

app.all('/api/auth/{*any}', toNodeHandler(auth));
app.use(express.json());
app.use('/api/v1', router);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello Rail Buddy!');
});

export default app;