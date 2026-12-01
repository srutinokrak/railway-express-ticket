import express from 'express';

const router = express.Router({ caseSensitive: true, strict: true });

router.get('/events', (req, res) => {
  res.send('events');
});

// mount the router on an app
app.use('/calendar', router);