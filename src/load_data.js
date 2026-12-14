import fs from 'node:fs/promises';
import { ObjectId } from 'mongodb';
import * as board from './board.js';

const DATA_FOLDER = './data';
const DATA_FILE = 'data.json';

const dataString = await fs.readFile(DATA_FOLDER + '/' + DATA_FILE, 'utf8');

const drivers = JSON.parse(dataString);

await board.deleteDrivers();
for (let driver of drivers) {
    if (driver.trips) {
        driver.trips = driver.trips.map(trip => ({
            _id: new ObjectId(),
            ...trip
        }));
    }
    await board.addDriver(driver);
}

await fs.rm(board.UPLOADS_FOLDER, { recursive: true, force: true });
await fs.mkdir(board.UPLOADS_FOLDER);
await fs.cp(DATA_FOLDER + '/images', board.UPLOADS_FOLDER, { recursive: true });

console.log('Demo data loaded');