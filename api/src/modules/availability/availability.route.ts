import express from 'express';

export const availabilityRouter = express.Router();

availabilityRouter.get('/', (req, res) => {
  res.send('server is available and coming by rail road');
});

availabilityRouter.get('/events', (req, res) => {
   res.send({message: 'tom tom'})
})

// mount the router on an app
