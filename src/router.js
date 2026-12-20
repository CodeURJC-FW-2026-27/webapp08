import express from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';
import path from 'node:path';
import * as board from './board.js';

const router = express.Router();
export default router;

const upload = multer({
    dest: board.UPLOADS_FOLDER,
    fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith('image/'))
});

const COMMUNITIES = ['Andalucia', 'Cataluña', 'Madrid', 'Valencia', 'Galicia', 'Murcia', 'Vasco',
    'Navarra', 'Extremadura', 'Canarias', 'Baleares', 'Ceuta', 'Melilla', 'Asturias', 'Cantabria'];
const VEHICLES = ['Normal', 'XL', 'Eco', 'Luxury'];

//-------------- Helpers ----------------

async function validateDriver(body, isEdit, currentID, file) {
    const name = body.DriverName ? body.DriverName.trim() : '';
    const community = body.AutonomousComunity;
    const cartype = body.Cartype;
    const punctuation = parseFloat(body.puntuation);
    const experience = parseInt(body.experience);
    const availableSpots = parseInt(body.AvailableSpots);

    if (!name || !community || !cartype || isNaN(punctuation) || isNaN(experience) || isNaN(availableSpots)) {
        return "Todas los campos son obligatorios y deben ser válidos.";
    }
    if (!COMMUNITIES.includes(community)) {
        return "La comunidad autónoma no es válida.";
    }
    if (!VEHICLES.includes(cartype)) {
        return "El tipo de vehículo no es válido.";
    }
    if (!isEdit && !file) {
        return "Se requiere una imagen válida para el conductor.";
    }
    if (name.length < 3 || name.length > 50) {
        return "El nombre debe tener entre 3 y 50 caracteres.";
    }
    if (!/^[A-ZÁÉÍÓÚÑ]/.test(name)) {
        return "El nombre debe comenzar con una letra mayúscula.";
    }
    if (punctuation < 0 || punctuation > 5) {
        return "La puntuación debe ser un número entre 0 y 5.";
    }
    if (experience < 0) {
        return "La experiencia debe ser un número no negativo.";
    }
    if (availableSpots < 1 || availableSpots > 8) {
        return "Los asientos disponibles deben ser un número entre 1 y 8.";
    }

    // Check for duplicate names
    const duplicate = await board.getDriverByName(name);

    if (duplicate) {
        const duplicateId = duplicate._id ? duplicate._id.toString() : duplicate.id;
        if (!isEdit || duplicateId !== currentID) {
            return "Un conductor con este nombre ya existe.";
        }
    }
    return null; // No validation errors
}

function renderConfirmation(res, { title, message, nextUrl, buttonText }) {
    return res.render('confirmation', {
        pageTittle: `${title} - CarMe`,
        message,
        nextUrl,
        buttonText
    });
}

function renderError(res, status, message, backUrl = '/', buttonText = 'Volver a la página principal', title = 'Error') {
    return res.status(status).render('confirmation', {
        pageTittle: `${title} - CarMe`,
        message,
        backUrl,
        buttonText
    });
}

// Deletes an image from the uploads folder, ignoring it if it no longer exists
async function deleteUploadedImage(filename) {
    if (!filename) return;
    try {
        await fs.unlink(path.join(board.UPLOADS_FOLDER, filename));
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Error deleting image file:', error);
        }
    }
}

// Deletes an image only if no driver or trip uses it anymore (trip images can be shared)
async function deleteImageIfUnused(image) {
    if (image && !(await board.isImageInUse(image))) {
        await deleteUploadedImage(image);
    }
}

// Deletes the images of a removed driver and its trips, keeping those still used by other drivers
async function deleteDriverImages(driver) {
    const images = new Set([driver.image, ...(driver.trips ?? []).map(trip => trip.image)]);
    for (const image of images) {
        await deleteImageIfUnused(image);
    }
}

// True if the value is a valid MongoDB ObjectId (24 hexadecimal characters)
function isValidId(id) {
    return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
}

// Removes the file uploaded with the request, if any (used when the request fails)
async function removeUploadedFile(req) {
    if (req.file) {
        await deleteUploadedImage(req.file.filename);
    }
}

// Validates a text field of a trip (title, origin, destination)
function validateTripText(value, label) {
    if (value.length < 3 || value.length > 100) {
        return `El ${label} debe tener entre 3 y 100 caracteres.`;
    }
    if (!/^[A-ZÁÉÍÓÚÑ]/.test(value)) {
        return `El ${label} debe comenzar con una letra mayúscula.`;
    }
    return null;
}

// Converts "2026-11-20T09:00" (datetime-local) to "20/11/2026 09:00" (format used in the data)
function formatDateHour(value) {
    const [date, time] = value.split('T');
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year} ${time}`;
}

// Converts "20/11/2026 09:00" to "2026-11-20T09:00"
function toDateTimeLocal(dateHour) {
    if (!dateHour || !dateHour.includes(' ')) return '';
    const [date, time] = dateHour.split(' ');
    const [day, month, year] = date.split('/');
    return `${year}-${month}-${day}T${time}`;
}

function validateTrip(body, driver, file, isEdit = false, currentTripId = null) {
    const title = body.tripTitle ? body.tripTitle.trim() : '';
    const origin = body.tripOrigin ? body.tripOrigin.trim() : '';
    const destination = body.tripDestination ? body.tripDestination.trim() : '';
    const dateTime = body.tripDateTime;
    const price = parseFloat(body.tripPrice);

    if (!title || !origin || !destination || !dateTime || isNaN(price)) {
        return "Todos los campos son obligatorios y deben ser válidos.";
    }

    const textError = validateTripText(title, 'título')
        || validateTripText(origin, 'origen')
        || validateTripText(destination, 'destino');
    if (textError) {
        return textError;
    }
    if (origin.toLowerCase() === destination.toLowerCase()) {
        return "El origen y el destino deben ser diferentes.";
    }

    const date = new Date(dateTime);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dateTime) || isNaN(date.getTime())) {
        return "La fecha y hora no son válidas.";
    }
    if (date <= new Date()) {
        return "La fecha y hora deben estar en el futuro.";
    }

    if (price < 0 || price > 500) {
        return "El precio debe ser un número entre 0 y 500.";
    }
    if (!isEdit && !file) {
        return "Se requiere una imagen de portada.";
    }

    // Check for duplicate trips of the same driver
    const formattedDate = formatDateHour(dateTime);
    const duplicate = (driver.trips || []).some(trip => {
        const tripIdStr = trip._id ? trip._id.toString() : '';
        if (isEdit && tripIdStr === currentTripId) return false; // Skip the current trip when editing
        return trip.origin.toLowerCase() === origin.toLowerCase() &&
            trip.destination.toLowerCase() === destination.toLowerCase() &&
            trip.dateHour === formattedDate;
    });
    if (duplicate) {
        return "Este conductor ya tiene un viaje con el mismo origen, destino y fecha.";
    }
    return null; // No validation errors
}

// Reads page, type and search from the query string and returns that page of drivers (filtered in Mongo)
async function getDriversPage(query) {
    const page = Math.max(parseInt(query.page) || 1, 1);

    const { drivers, totalPages } = await board.getDriversPaginated({
        vehicle: query.type,
        search: query.search,
        page
    });

    const nextPage = page < totalPages ? page + 1 : null;
    return { drivers, nextPage, totalPages };
}

// Renders a view to an HTML string
function renderToString(req, view, data) {
    return new Promise((resolve, reject) => {
        req.app.render(view, data, (error, html) => error ? reject(error) : resolve(html));
    });
}

//-------------- Drivers ----------------

// Renders only the first page; the next ones are loaded by the infinite scroll (GET /api/drivers)
router.get('/', async (req, res) => {
    const { type, search } = req.query;
    const { drivers, nextPage } = await getDriversPage({ ...req.query, page: 1 });

    res.render('main', {
        pageTittle: 'Welcome - CarMe',
        filter: drivers,
        nextPage,
        type,
        search
    });
});

// Returns the next page of driver cards as HTML for the infinite scroll
router.get('/api/drivers', async (req, res) => {
    try {
        const { drivers, nextPage } = await getDriversPage(req.query);
        const cards = await Promise.all(drivers.map(driver => renderToString(req, 'driverCard', driver)));
        return res.json({ html: cards.join(''), nextPage });
    } catch (error) {
        console.error('Error loading drivers page:', error);
        return res.status(500).json({ error: 'No se han podido cargar más conductores.' });
    }
});

// Checks via AJAX if a driver name already exists (excluding the current driver when editing)
router.get('/api/drivers/check-name', async (req, res) => {
    const name = req.query.name ? req.query.name.trim() : '';
    const excludeId = req.query.excludeId ? req.query.excludeId.trim() : '';

    if (!name) {
        return res.json({ exists: false });
    }

    try {
        const duplicate = await board.getDriverByName(name);
        const duplicateId = duplicate?._id ? duplicate._id.toString() : duplicate?.id;
        const exists = Boolean(duplicate) && (!excludeId || duplicateId !== excludeId);

        return res.json({ exists });
    } catch (error) {
        console.error('Error checking driver name:', error);
        return res.status(500).json({ error: 'No se pudo comprobar el nombre del conductor.' });
    }
});

router.get('/newdriver', (req, res) => {
    res.render('newdriver', {
        pageTittle: 'New driver - CarMe'
    });
});

router.get('/editdriver/:id', async (req, res) => {
    try {
        const driver = await board.getDriver(req.params.id);

        if (!driver) {
            return renderError(res, 404, 'Conductor no encontrado.');
        }

        driver._id = driver._id ? driver._id.toString() : driver.id;

        res.render('newdriver', {
            pageTittle: 'Edit driver - CarMe',
            driver: driver,
            selectedCommunity: { [driver.community]: true },
            selectedVehicle: { [driver.vehicle]: true }
        });
    } catch (error) {
        console.error('Error loading driver:', error);
        return renderError(res, 500, 'Ocurrió un error mientras se cargaban los datos del conductor. Por favor, inténtelo de nuevo más tarde.');
    }
});

router.get('/detail/:id', async (req, res) => {
    const driverId = req.params.id;

    if (!driverId) {
        return renderError(res, 400, 'Se requiere el ID del conductor.');
    }

    try {
        const driver = await board.getDriver(driverId);

        if (!driver) {
            return renderError(res, 404, 'Conductor no encontrado.');
        }

        driver._id = driver._id ? driver._id.toString() : driver.id;

        res.render('detail', {
            pageTittle: `${driver.name} - CarMe`,
            driver: driver,
            driverId: driver._id
        });
    } catch (error) {
        console.error('Error loading driver details:', error);
        return renderError(res, 500, 'Ocurrió un error mientras se cargaban los detalles del conductor. Por favor, inténtelo de nuevo más tarde.');
    }
});

// Creates a new driver, or updates an existing one when the form sends driverId
router.post('/newdriver', upload.single('image'), async (req, res) => {
    const isEdit = Boolean(req.body.driverId);
    const currentID = req.body.driverId ? req.body.driverId.trim() : '';

    try {
        const validationError = await validateDriver(req.body, isEdit, currentID, req.file);

        if (validationError) {
            await removeUploadedFile(req);
            return res.status(400).json({ error: validationError });
        }

        // When editing, the old image is deleted if it is replaced or removed
        const removeImage = req.body.removeImage === 'true';
        let finalImage = req.body.oldImage || null;

        if (req.file) {
            finalImage = req.file.filename;
            if (isEdit) {
                await deleteUploadedImage(req.body.oldImage);
            }
        } else if (isEdit && removeImage) {
            await deleteUploadedImage(req.body.oldImage);
            finalImage = null;
        }

        const driverData = {
            name: req.body.DriverName.trim(),
            community: req.body.AutonomousComunity,
            vehicle: req.body.Cartype,
            puntuation: parseFloat(req.body.puntuation),
            experience: parseInt(req.body.experience),
            availableSpots: parseInt(req.body.AvailableSpots),
            availability: req.body.Availability === 'on',
            image: finalImage
        };

        if (isEdit) {
            driverData.id = currentID;
            await board.updateDriver(driverData);
            return res.status(200).json({ redirectUrl: `/detail/${currentID}` });
        }

        const result = await board.addDriver(driverData);
        return res.status(200).json({ redirectUrl: `/detail/${result.insertedId.toString()}` });

    } catch (error) {
        console.error('Error processing driver data:', error);
        await removeUploadedFile(req);
        return res.status(500).json({
            error: 'Ocurrió un error al procesar la solicitud. Por favor, inténtelo de nuevo más tarde.'
        });
    }
});

// Deletes a driver, its trips and their images (called with AJAX from the detail page)
router.delete('/driver/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Identificador de conductor no válido.' });
    }

    try {
        // mongodb driver v4: findOneAndDelete returns { value: deletedDocument | null }
        const { value: driver } = await board.deleteDriver(id);

        if (!driver) {
            return res.status(404).json({ error: 'Conductor no encontrado.' });
        }

        // The driver is already deleted: an image cleanup failure is only logged
        await deleteDriverImages(driver).catch(error => console.error('Error deleting driver images:', error));

        return res.status(200).json({ message: 'Conductor eliminado correctamente.' });
    } catch (error) {
        console.error('Error deleting driver:', error);
        return res.status(500).json({ error: 'Ha ocurrido un problema y no se ha podido eliminar al conductor.' });
    }
});

//-------------- Trips ----------------

router.get('/edittrip/:tripId/:driverId', async (req, res) => {
    const { tripId, driverId } = req.params;

    try {
        const driver = await board.getDriver(driverId);
        const trip = driver?.trips?.find(t => t._id.toString() === tripId);

        if (!driver || !trip) {
            return renderError(res, 404, 'Conductor o viaje no encontrado.', driver ? `/detail/${driverId}` : '/', 'Volver');
        }

        trip._id = trip._id.toString();
        trip.dateTimeInput = toDateTimeLocal(trip.dateHour);

        res.render('editTrip', {
            pageTittle: 'Editar viaje - CarMe',
            trip: trip,
            driverId: driverId
        });
    } catch (error) {
        console.error('Error loading trip for editing:', error);
        return renderError(res, 500, 'Ocurrió un error al cargar el viaje. Por favor, inténtelo de nuevo más tarde.', `/detail/${driverId}`, 'Volver al perfil del conductor', 'Error del servidor');
    }
});

// Creates a new trip, or updates an existing one when the form sends tripId
router.post('/newtrip', upload.single('tripImage'), async (req, res) => {
    const { driverId, tripId, oldImage } = req.body;
    const isEdit = Boolean(tripId);

    const driver = await board.getDriver(driverId);
    if (!driver) {
        await removeUploadedFile(req);
        return res.status(404).json({ error: 'Conductor no encontrado.' });
    }

    const trip = {
        title: req.body.tripTitle.trim(),
        origin: req.body.tripOrigin.trim(),
        destination: req.body.tripDestination.trim(),
        dateHour: formatDateHour(req.body.tripDateTime),
        price: parseFloat(req.body.tripPrice),
        intercommunity: req.body.isIntercommunity === 'on',
        image: req.file ? req.file.filename : oldImage
    };

    if (!isEdit) {
        const savedTrip = await board.addTrip(driverId, trip);
        return res.status(201).json({
            trip: savedTrip,
            driverId
        });
    } else {
        await board.updateTrip(driverId, tripId, trip);

        // Delete the old image only if a new one was uploaded and nobody else uses it
        if (req.file && oldImage && oldImage !== req.file.filename) {
            await deleteImageIfUnused(oldImage).catch(err => console.error('Error deleting old trip image:', err));
        }

        return res.status(200).json({
            trip: { _id: tripId, ...trip },
            driverId
        });
    }
});

// Deletes a trip of a driver and its image (called with AJAX from the detail page)
router.delete('/driver/:driverId/trip/:tripId', async (req, res) => {
    const { driverId, tripId } = req.params;

    if (!isValidId(driverId) || !isValidId(tripId)) {
        return res.status(400).json({ error: 'Identificador de conductor o de viaje no válido.' });
    }

    try {
        const driver = await board.getDriver(driverId);
        if (!driver) {
            return res.status(404).json({ error: 'Conductor no encontrado.' });
        }

        const trip = driver.trips?.find(t => t._id.toString() === tripId);
        if (!trip) {
            return res.status(404).json({ error: 'Viaje no encontrado.' });
        }

        const result = await board.deleteTrip(driverId, tripId);
        // Another request may have deleted it after we read the driver
        if (result.modifiedCount === 0) {
            return res.status(404).json({ error: 'Viaje no encontrado.' });
        }

        // The trip is already deleted: an image cleanup failure is only logged
        await deleteImageIfUnused(trip.image).catch(error => console.error('Error deleting trip image:', error));

        return res.status(200).json({ message: 'Viaje eliminado correctamente.' });
    } catch (error) {
        console.error('Error deleting trip:', error);
        return res.status(500).json({ error: 'No se ha podido eliminar el viaje.' });
    }
});

//-------------- Images ----------------

// Serves any uploaded image (drivers and trips) by its file name.
// The "root" option prevents reading files outside the uploads folder.
router.get('/image/:name', (req, res) => {
    res.sendFile(req.params.name, { root: board.UPLOADS_FOLDER }, (error) => {
        if (error && !res.headersSent) {
            res.status(404).send('Image not found');
        }
    });
});
