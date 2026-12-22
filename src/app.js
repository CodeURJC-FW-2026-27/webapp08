import express from 'express';
import mustacheExpress from 'mustache-express';

import router from './router.js';
import './load_data.js';

const app = express();
app.use(express.static('./public'));


app.set('view engine', 'html');
app.engine('html', mustacheExpress(), ".html");
app.set('views', './views');
// mustache-express caches a view rendered on its own (driverCard in GET /api/drivers) under a different
// name than when it is used as a partial, so the partial would then render empty in the main page
app.set('view cache', false);

app.use(express.urlencoded({ extended: true }));

app.use('/', router);

app.listen(3000, () => console.log('Web ready in http://localhost:3000/'));