'use strict';

//-------------- Spinner ----------------

// Shows the global loading overlay
function showSpinner() {
    document.getElementById('appSpinner')?.classList.remove('d-none');
}

// Hides the global loading overlay
function hideSpinner() {
    document.getElementById('appSpinner')?.classList.add('d-none');
}

//-------------- Modal ----------------

// Opens the shared modal; resolves true if the user confirms, false if it is closed any other way
function showModal({ title, message, confirmText = null, cancelText = 'Cerrar' }) {
    const modalElement = document.getElementById('appModal');
    const confirmButton = document.getElementById('appModalConfirm');

    document.getElementById('appModalTitle').textContent = title;
    document.getElementById('appModalBody').textContent = message;
    document.getElementById('appModalCancel').textContent = cancelText;
    confirmButton.textContent = confirmText ?? '';
    confirmButton.classList.toggle('d-none', !confirmText);

    const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

    return new Promise(resolve => {
        let confirmed = false;

        const onConfirm = () => {
            confirmed = true;
            modal.hide();
        };

        // Resolves once, when the modal has finished closing, and removes the listeners
        const onHidden = () => {
            confirmButton.removeEventListener('click', onConfirm);
            modalElement.removeEventListener('hidden.bs.modal', onHidden);
            resolve(confirmed);
        };

        confirmButton.addEventListener('click', onConfirm);
        modalElement.addEventListener('hidden.bs.modal', onHidden);
        modal.show();
    });
}

// Shows an error message with a single close button
function showError(message, title = 'Error') {
    return showModal({ title, message });
}

// Asks the user to confirm an action; resolves true if accepted
function confirmAction(message, confirmText = 'Aceptar', title = 'Confirmar') {
    return showModal({ title, message, confirmText, cancelText: 'Cancelar' });
}

//-------------- Server requests ----------------

// Sends a request to the server and returns the parsed JSON (or null); throws an Error with a user-facing message.
// Usage:
//   try {
//       const data = await apiRequest(url, { method: 'DELETE' });
//       ...
//   } catch (error) {
//       showError(error.message);
//   }
async function apiRequest(url, { method = 'GET', body = null, useSpinner = true } = {}) {
    if (useSpinner) showSpinner();

    try {
        let response;
        try {
            // No Content-Type header: the browser sets it (with boundary) for FormData
            response = await fetch(url, { method, body });
        } catch {
            throw new Error('No se ha podido conectar con el servidor.');
        }

        const isJson = response.headers.get('Content-Type')?.includes('application/json');
        const data = isJson ? await response.json() : null;

        if (!response.ok) {
            throw new Error(data?.error || 'Ha ocurrido un error inesperado. Inténtalo de nuevo.');
        }
        return data;
    } finally {
        if (useSpinner) hideSpinner();
    }
}

//-------------- Infinite scroll ----------------

// Minimum time (ms) the "loading more" spinner stays visible
const MIN_LOADING_TIME = 800;

// Resolves after the given milliseconds
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Loads the next pages of drivers on the main page when the user scrolls near the end of the grid
function initInfiniteScroll() {
    const grid = document.getElementById('drivers-grid');
    const sentinel = document.getElementById('scroll-sentinel');
    if (!grid || !sentinel) return;

    const spinner = document.getElementById('scroll-spinner');
    const noMoreDrivers = document.getElementById('no-more-drivers');
    const { type, search } = grid.dataset;
    let nextPage = grid.dataset.nextPage || null;
    let loading = false;

    const observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting) loadNextPage();
    }, { rootMargin: '200px' });

    // Stops observing and tells the user there are no more drivers
    function finish() {
        observer.disconnect();
        noMoreDrivers.classList.remove('d-none');
    }

    async function loadNextPage() {
        if (!nextPage || loading) return;
        loading = true;
        spinner.classList.remove('d-none');

        const params = new URLSearchParams({ page: nextPage });
        if (type) params.set('type', type);
        if (search) params.set('search', search);

        try {
            // Waits at least MIN_LOADING_TIME so the spinner is visible even when the server answers instantly
            const [data] = await Promise.all([
                apiRequest('/api/drivers?' + params, { useSpinner: false }),
                wait(MIN_LOADING_TIME)
            ]);
            grid.insertAdjacentHTML('beforeend', data.html);
            nextPage = data.nextPage;
        } catch (error) {
            nextPage = null;
            observer.disconnect();
            showError(error.message);
            return;
        } finally {
            loading = false;
            spinner.classList.add('d-none');
        }

        if (!nextPage) {
            finish();
        } else {
            // Observe again so the callback runs if the sentinel is still visible (e.g. on tall screens)
            observer.unobserve(sentinel);
            observer.observe(sentinel);
        }
    }

    if (nextPage) {
        observer.observe(sentinel);
    } else {
        finish();
    }
}

//-------------- Delete driver ----------------

// Deletes the driver from the detail page after confirmation and goes back to the main page
function initDeleteDriver() {
    const button = document.getElementById('delete-driver-btn');
    if (!button) return;

    button.addEventListener('click', async () => {
        const { driverId, driverName } = button.dataset;

        const confirmed = await confirmAction(
            `¿Seguro que quieres eliminar a ${driverName}? Se borrarán también sus viajes.`,
            'Eliminar'
        );
        if (!confirmed) return;

        try {
            await apiRequest(`/driver/${driverId}`, { method: 'DELETE' });
            window.location.href = '/';
        } catch (error) {
            showError(error.message);
        }
    });
}

//-------------- Delete trip ----------------

// Deletes a trip from the detail page after confirmation and removes its card without reloading
function initDeleteTrip() {
    const tripsList = document.getElementById('trips-list');
    if (!tripsList) return;

    // Event delegation: one listener for every delete button, including trips added later
    tripsList.addEventListener('click', async event => {
        const button = event.target.closest('.delete-trip-btn');
        if (!button) return;

        const tripColumn = button.closest('[data-trip-id]');
        const { tripId } = tripColumn.dataset;
        const { driverId } = tripsList.dataset;
        const tripTitle = tripColumn.querySelector('h3')?.textContent ?? 'este viaje';

        const confirmed = await confirmAction(`¿Seguro que quieres eliminar el viaje "${tripTitle}"?`, 'Eliminar');
        if (!confirmed) return;

        try {
            await apiRequest(`/driver/${driverId}/trip/${tripId}`, { method: 'DELETE' });
            tripColumn.remove();
            if (!tripsList.querySelector('[data-trip-id]')) {
                document.getElementById('no-trips').classList.remove('d-none');
            }
        } catch (error) {
            showError(error.message);
        }
    });
}

//-------------- Form Validation ----------------

// Attaches live validation (input/change) to all fields of a form
function initLiveFieldValidation(form, fieldValidators) {
    if (!form) return;

    Object.entries(fieldValidators).forEach(([fieldName, validatorFn]) => {
        const field = form.elements[fieldName];
        if (!field) return;

        const eventName = field.tagName === 'SELECT' || field.type === 'file' ? 'change' : 'input';
        field.addEventListener(eventName, () => {
            setFieldError(field, validatorFn(field, form));
        });
    });
}

// Connects live validators to both driver and trip forms
function initLiveFormValidations() {
    const driverForm = document.getElementById('driver-form');
    if (driverForm) {
        const isEdit = Boolean(driverForm.elements.driverId?.value?.trim());
        initLiveFieldValidation(driverForm, {
            AutonomousComunity: f => f.value ? '' : 'Debes seleccionar una comunidad autónoma.',
            Cartype: f => f.value ? '' : 'Debes seleccionar un tipo de vehículo.',
            puntuation: f => validateNumberField(f.value, 'puntuación', { min: 0, max: 5 }),
            experience: f => validateNumberField(f.value, 'experiencia', { min: 0, integer: true }),
            AvailableSpots: f => validateNumberField(f.value, 'plazas disponibles', { min: 1, max: 8, integer: true }),
            image: f => validateImageField(f, !isEdit)
        });
    }

    const tripForm = document.getElementById('new-trip-form');
    if (tripForm) {
        initLiveFieldValidation(tripForm, {
            tripTitle: f => validateTextField(f.value, 'título', 3, 100),
            tripOrigin: f => validateTextField(f.value, 'origen', 3, 100),
            tripDestination: (f, form) => {
                const err = validateTextField(f.value, 'destino', 3, 100);
                if (err) return err;
                const origin = form.elements.tripOrigin?.value?.trim().toLowerCase();
                if (origin && origin === f.value.trim().toLowerCase()) {
                    return 'El origen y el destino deben ser diferentes.';
                }
                return '';
            },
            tripDateTime: f => validateFutureDateField(f.value),
            tripPrice: f => validateNumberField(f.value, 'precio', { min: 0, max: 500 }),
            tripImage: f => validateImageField(f, true)
        });
    }
}

// Shows or clears a Bootstrap validation error below a form field
function setFieldError(field, message) {
    if (!field) return;

    let feedback = field.parentElement.querySelector('.invalid-feedback');
    if (!feedback) {
        feedback = document.createElement('div');
        feedback.className = 'invalid-feedback';
        field.insertAdjacentElement('afterend', feedback);
    }

    if (message) {
        field.classList.add('is-invalid');
        field.classList.remove('is-valid');
        feedback.textContent = message;
    } else {
        field.classList.remove('is-invalid');
        field.classList.add('is-valid');
        feedback.textContent = '';
    }
}

// Validates required text fields (length and starting uppercase letter)
function validateTextField(value, label, minLen = 3, maxLen = 50) {
    const trimmed = value ? value.trim() : '';
    if (!trimmed) {
        return `El campo ${label} es obligatorio.`;
    }
    if (trimmed.length < minLen || trimmed.length > maxLen) {
        return `El ${label} debe tener entre ${minLen} y ${maxLen} caracteres.`;
    }
    if (!/^[A-ZÁÉÍÓÚÑ]/.test(trimmed)) {
        return `El ${label} debe comenzar con una letra mayúscula.`;
    }
    return '';
}

// Validates numeric fields within an optional [min, max] range
function validateNumberField(rawValue, label, { min = null, max = null, integer = false } = {}) {
    if (rawValue === '' || rawValue === null || rawValue === undefined) {
        return `El campo ${label} es obligatorio.`;
    }
    const num = Number(rawValue);
    if (Number.isNaN(num)) {
        return `El campo ${label} debe ser un número válido.`;
    }
    if (integer && !Number.isInteger(num)) {
        return `El campo ${label} debe ser un número entero.`;
    }
    if (min !== null && num < min) {
        return `El campo ${label} debe ser mayor o igual que ${min}.`;
    }
    if (max !== null && num > max) {
        return `El campo ${label} debe ser menor o igual que ${max}.`;
    }
    return '';
}

// Validates required image file inputs (optional when editing)
function validateImageField(fileInput, isRequired = true) {
    const file = fileInput?.files?.[0];
    if (!file) {
        return isRequired ? 'Debes seleccionar una imagen.' : '';
    }
    if (!file.type.startsWith('image/')) {
        return 'El archivo seleccionado debe ser una imagen.';
    }
    return '';
}

// Checks via AJAX if a driver name already exists on the server
async function checkDriverNameDuplicate(name, excludeId = '') {
    const params = new URLSearchParams({ name: name.trim() });
    if (excludeId) params.set('excludeId', excludeId);

    const data = await apiRequest(`/api/drivers/check-name?${params}`, { useSpinner: false });
    return Boolean(data?.exists);
}

// Validates the create/edit driver form (reused in both modes)
async function validateDriverForm(form) {
    const driverId = form.elements.driverId?.value?.trim() || '';
    const isEdit = Boolean(driverId);

    const nameField = form.elements.DriverName;
    const communityField = form.elements.AutonomousComunity;
    const vehicleField = form.elements.Cartype;
    const punctuationField = form.elements.puntuation;
    const experienceField = form.elements.experience;
    const spotsField = form.elements.AvailableSpots;
    const imageField = form.elements.image;

    let nameError = validateTextField(nameField.value, 'nombre', 3, 50);
    if (!nameError) {
        try {
            const exists = await checkDriverNameDuplicate(nameField.value, driverId);
            if (exists) {
                nameError = 'Ya existe un conductor con este nombre.';
            }
        } catch {
            // If AJAX check fails, let server validation handle it on submit
        }
    }

    const communityError = communityField.value ? '' : 'Debes seleccionar una comunidad autónoma.';
    const vehicleError = vehicleField.value ? '' : 'Debes seleccionar un tipo de vehículo.';
    const punctuationError = validateNumberField(punctuationField.value, 'puntuación', { min: 0, max: 5 });
    const experienceError = validateNumberField(experienceField.value, 'experiencia', { min: 0, integer: true });
    const spotsError = validateNumberField(spotsField.value, 'plazas disponibles', { min: 1, max: 8, integer: true });
    const imageError = validateImageField(imageField, !isEdit);

    setFieldError(nameField, nameError);
    setFieldError(communityField, communityError);
    setFieldError(vehicleField, vehicleError);
    setFieldError(punctuationField, punctuationError);
    setFieldError(experienceField, experienceError);
    setFieldError(spotsField, spotsError);
    setFieldError(imageField, imageError);

    return !nameError && !communityError && !vehicleError && !punctuationError && !experienceError && !spotsError && !imageError;
}

// Checks driver name availability in real time as the user types (debounced)
function initDriverNameLiveValidation() {
    const form = document.getElementById('driver-form');
    const nameField = form?.elements?.DriverName;
    if (!form || !nameField) return;

    let timer = null;

    nameField.addEventListener('input', () => {
        clearTimeout(timer);
        const basicError = validateTextField(nameField.value, 'nombre', 3, 50);
        if (basicError) {
            setFieldError(nameField, basicError);
            return;
        }

        timer = setTimeout(async () => {
            const driverId = form.elements.driverId?.value?.trim() || '';
            try {
                const exists = await checkDriverNameDuplicate(nameField.value, driverId);
                setFieldError(nameField, exists ? 'Ya existe un conductor con este nombre.' : '');
            } catch {
                // Keep UI responsive if the background check fails
            }
        }, 350);
    });
}

// Validates that a datetime-local string is valid and in the future
function validateFutureDateField(value) {
    if (!value) {
        return 'La fecha y hora son obligatorias.';
    }
    const date = new Date(value);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || Number.isNaN(date.getTime())) {
        return 'La fecha y hora no son válidas.';
    }
    if (date <= new Date()) {
        return 'La fecha y hora deben estar en el futuro.';
    }
    return '';
}

// Validates the create/edit trip form (reused for both #new-trip-form and inline edit)
function validateTripForm(form) {
    const isEdit = Boolean(form.elements.tripId?.value?.trim());

    const titleField = form.elements.tripTitle;
    const originField = form.elements.tripOrigin;
    const destinationField = form.elements.tripDestination;
    const dateTimeField = form.elements.tripDateTime;
    const priceField = form.elements.tripPrice;
    const imageField = form.elements.tripImage;

    const titleError = validateTextField(titleField.value, 'título', 3, 100);
    const originError = validateTextField(originField.value, 'origen', 3, 100);
    let destinationError = validateTextField(destinationField.value, 'destino', 3, 100);

    if (!originError && !destinationError &&
        originField.value.trim().toLowerCase() === destinationField.value.trim().toLowerCase()) {
        destinationError = 'El origen y el destino deben ser diferentes.';
    }

    const dateTimeError = validateFutureDateField(dateTimeField.value);
    const priceError = validateNumberField(priceField.value, 'precio', { min: 0, max: 500 });
    const imageError = validateImageField(imageField, !isEdit);

    setFieldError(titleField, titleError);
    setFieldError(originField, originError);
    setFieldError(destinationField, destinationError);
    setFieldError(dateTimeField, dateTimeError);
    setFieldError(priceField, priceError);
    setFieldError(imageField, imageError);

    return !titleError && !originError && !destinationError && !dateTimeError && !priceError && !imageError;
}

// Clears Bootstrap validation classes when resetting a form
function resetFormValidation(form) {
    form.querySelectorAll('.is-invalid, .is-valid').forEach(el => {
        el.classList.remove('is-invalid', 'is-valid');
    });
    form.querySelectorAll('.invalid-feedback').forEach(el => {
        el.textContent = '';
    });
}

//------------ Create / Edit driver -------------


// Sends a form with FormData via AJAX, keeping the spinner visible briefly and showing errors in a modal
async function submitForm(form, url = form.action) {
    const formData = new FormData(form);
    showSpinner();

    try {
        const [data] = await Promise.all([
            apiRequest(url, {
                method: 'POST',
                body: formData,
                useSpinner: false
            }),
            wait(500)
        ]);
        return data;
    } catch (error) {
        showError(error.message);
        return null;
    } finally {
        hideSpinner();
    }
}

// Submits the create/edit driver form via AJAX and redirects to the detail page on success
function initDriverForm() {
    const form = document.getElementById('driver-form');
    if (!form) return;

    form.addEventListener('submit', async event => {
        event.preventDefault();

        //hook for client-side validation 
        if (typeof validateDriverForm === 'function' && !(await validateDriverForm(form))) {
            return;
        }

        const data = await submitForm(form);
        if (data) {
            window.location.href = data.redirectUrl;
        }
    });
}

//------------ Trips -------------

// Creates a paragraph element containing a bold label followed by text
function createTripDetailParagraph(labelText, valueText, marginClass = 'mb-1') {
    const paragraph = document.createElement('p');
    paragraph.className = marginClass;

    const strong = document.createElement('strong');
    strong.textContent = labelText;

    paragraph.appendChild(strong);
    paragraph.appendChild(document.createTextNode(' ' + valueText));

    return paragraph;
}

// Builds a trip card DOM tree matching the detail.html Mustache template
function createTripCardElement(trip, driverId) {
    const colDiv = document.createElement('div');
    colDiv.className = 'col d-flex';
    colDiv.dataset.tripId = trip._id;

    const article = document.createElement('article');
    article.className = 'card h-100 w-100 p-4 text-center d-flex flex-column justify-content-between';

    const infoDiv = document.createElement('div');

    const img = document.createElement('img');
    img.src = `/image/${trip.image}`;
    img.alt = trip.title;
    img.className = 'card-img-top rounded mb-3';
    img.style.height = '150px';
    img.style.objectFit = 'cover';

    const title = document.createElement('h3');
    title.className = 'mb-3';
    title.textContent = trip.title;

    const originP = createTripDetailParagraph('Origen:', trip.origin);
    const destinationP = createTripDetailParagraph('Destino:', trip.destination);
    const dateHourP = createTripDetailParagraph('Fecha y hora:', trip.dateHour);
    const priceP = createTripDetailParagraph('Precio:', `${trip.price}€`);

    const intercommunityP = document.createElement('p');
    intercommunityP.className = 'mb-3';

    const intercommunityStrong = document.createElement('strong');
    intercommunityStrong.textContent = 'Intercomunitario:';
    intercommunityP.appendChild(intercommunityStrong);
    intercommunityP.appendChild(document.createTextNode(' '));

    if (trip.intercommunity) {
        const badge = document.createElement('span');
        badge.className = 'badge-intercomunitary';
        badge.textContent = 'Sí';
        intercommunityP.appendChild(badge);
    } else {
        intercommunityP.appendChild(document.createTextNode('No'));
    }

    infoDiv.appendChild(img);
    infoDiv.appendChild(title);
    infoDiv.appendChild(originP);
    infoDiv.appendChild(destinationP);
    infoDiv.appendChild(dateHourP);
    infoDiv.appendChild(priceP);
    infoDiv.appendChild(intercommunityP);

    const buttonsDiv = document.createElement('div');
    buttonsDiv.className = 'd-flex justify-content-center gap-2';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-success px-3 edit-trip-btn';
    editBtn.textContent = 'Editar';
    
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger px-3 delete-trip-btn';
    deleteBtn.textContent = 'Eliminar';

    buttonsDiv.appendChild(editBtn);
    buttonsDiv.appendChild(deleteBtn);

    article.appendChild(infoDiv);
    article.appendChild(buttonsDiv);
    colDiv.appendChild(article);

    return colDiv;
}

// Submits the new trip form via AJAX, appends the new card to the DOM and resets the form
function initNewTripForm() {
    const form = document.getElementById('new-trip-form');
    const tripsList = document.getElementById('trips-list');
    if (!form || !tripsList) return;

    form.addEventListener('submit', async event => {
        event.preventDefault();

        if (!validateTripForm(form)) {
            return;
        }

        const formData = new FormData(form);
        try {
            const data = await apiRequest(form.action, {
                method: 'POST',
                body: formData
            });
            
            document.getElementById('no-trips')?.classList.add('d-none');

            const newCard = createTripCardElement(data.trip, data.driverId);
            tripsList.appendChild(newCard);

            form.reset();
            resetFormValidation(form);
            await showModal({
            title: 'Viaje creado',
            message: 'El viaje ha sido añadido con éxito.',
            cancelText: 'Aceptar'
});
        } catch (error) {
            showError(error.message);
        }
    });
}



//------------ Edit trip inline -------------

// Converts "20/11/2026 09:00" to "2026-11-20T09:00" for datetime-local inputs
function toDateTimeLocal(dateHour) {
    if (!dateHour || !dateHour.includes(' ')) return '';
    const [date, time] = dateHour.split(' ');
    const [day, month, year] = date.split('/');
    return `${year}-${month}-${day}T${time}`;
}

// Extracts the current trip values from a rendered trip card element
function getTripDataFromCard(tripColumn, tripId) {
    const paragraphs = tripColumn.querySelectorAll('p');
    const getValue = (p) => p.textContent.split(':').slice(1).join(':').trim();
    const imgSrc = tripColumn.querySelector('img')?.getAttribute('src') || '';

    return {
        _id: tripId,
        title: tripColumn.querySelector('h3')?.textContent.trim() || '',
        origin: getValue(paragraphs[0]),
        destination: getValue(paragraphs[1]),
        dateHour: getValue(paragraphs[2]),
        price: parseFloat(getValue(paragraphs[3])),
        intercommunity: getValue(paragraphs[4]) === 'Sí',
        image: imgSrc.replace('/image/', '')
    };
}

// Handles inline editing: replaces the trip card with a cloned form filled with its data
function initEditTrip() {
    const tripsList = document.getElementById('trips-list');
    const templateForm = document.getElementById('new-trip-form');
    if (!tripsList || !templateForm) return;

    const { driverId } = tripsList.dataset;

    // Event delegation: works for initial trips and newly added trips
    tripsList.addEventListener('click', event => {
        const editBtn = event.target.closest('.edit-trip-btn');
        if (!editBtn) return;

        const tripColumn = editBtn.closest('[data-trip-id]');
        const { tripId } = tripColumn.dataset;
        const trip = getTripDataFromCard(tripColumn, tripId);

        // Hide the original card article and build the edit form wrapper
        const originalArticle = tripColumn.querySelector('article');
        originalArticle.classList.add('d-none');

        const formWrapper = document.createElement('div');
        formWrapper.className = 'card h-100 w-100 p-4 border bg-white rounded';

        const heading = document.createElement('h3');
        heading.className = 'text-center mb-3 text-dark';
        heading.textContent = 'Editar viaje';

        // Clone the existing create form so all inputs and Bootstrap styles stay identical
        const editForm = templateForm.cloneNode(true);
        editForm.removeAttribute('id');

        // Fill hidden fields for edit mode
        const tripIdInput = document.createElement('input');
        tripIdInput.type = 'hidden';
        tripIdInput.name = 'tripId';
        tripIdInput.value = trip._id;
        editForm.appendChild(tripIdInput);

        const oldImageInput = document.createElement('input');
        oldImageInput.type = 'hidden';
        oldImageInput.name = 'oldImage';
        oldImageInput.value = trip.image;
        editForm.appendChild(oldImageInput);

        // Populate current values into the cloned form fields
        editForm.querySelector('[name="tripTitle"]').value = trip.title;
        editForm.querySelector('[name="tripOrigin"]').value = trip.origin;
        editForm.querySelector('[name="tripDestination"]').value = trip.destination;
        editForm.querySelector('[name="tripDateTime"]').value = toDateTimeLocal(trip.dateHour);
        editForm.querySelector('[name="tripPrice"]').value = trip.price;
        editForm.querySelector('[name="isIntercommunity"]').checked = trip.intercommunity;

        // Image is optional when editing
        const imageInput = editForm.querySelector('[name="tripImage"]');
        imageInput.removeAttribute('required');

        // Replace Cancel link with a button that restores the original card
        const cancelLink = editForm.querySelector('a');
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn btn-outline-dark';
        cancelBtn.textContent = 'Cancelar';
        cancelBtn.addEventListener('click', () => {
            formWrapper.remove();
            originalArticle.classList.remove('d-none');
        });
        cancelLink.replaceWith(cancelBtn);

        // Handle submit via AJAX and swap the card with updated data
        editForm.addEventListener('submit', async submitEvent => {
            submitEvent.preventDefault();

            if (!validateTripForm(editForm)) {
                return;
            }

            const formData = new FormData(editForm);
            try {
                const data = await apiRequest(editForm.action, {
                    method: 'POST',
                    body: formData
                });

                const updatedCard = createTripCardElement(data.trip, data.driverId);
                tripColumn.replaceWith(updatedCard);
                await showModal({
                title: 'Viaje actualizado',
                message: 'El viaje ha sido actualizado con éxito.',
                cancelText: 'Aceptar'
});
            } catch (error) {
                showError(error.message);
            }
        });

        formWrapper.appendChild(heading);
        formWrapper.appendChild(editForm);
        tripColumn.appendChild(formWrapper);
    });
}

//-------------- Image Picker Component ----------------

// Enhances any image file input with drag & drop, preview and a remove button
function initImagePicker(fileInput) {
    if (!fileInput || fileInput.dataset.pickerReady) return;
    fileInput.dataset.pickerReady = 'true';

    const form = fileInput.closest('form');
    const removeImageInput = form?.elements?.removeImage || null;
    const isDriverEdit = Boolean(form?.elements?.driverId?.value?.trim());

    const dropZone = document.createElement('div');
    dropZone.className = 'image-drop-zone border border-secondary border-dashed rounded p-3 text-center bg-light';
    dropZone.style.cursor = 'pointer';

    const hint = document.createElement('p');
    hint.className = 'small text-muted mb-2';
    hint.textContent = 'Arrastra y suelta una imagen aquí o haz clic para seleccionarla';

    const previewWrapper = document.createElement('div');
    previewWrapper.className = 'mt-2 d-none';

    const previewImg = document.createElement('img');
    previewImg.alt = 'Vista previa de la imagen';
    previewImg.className = 'img-thumbnail d-block mx-auto mb-2';
    previewImg.style.maxWidth = '200px';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn-sm btn-outline-danger';
    removeBtn.textContent = 'Quitar imagen';

    previewWrapper.appendChild(previewImg);
    previewWrapper.appendChild(removeBtn);

    fileInput.parentNode.insertBefore(dropZone, fileInput);
    dropZone.appendChild(hint);
    dropZone.appendChild(fileInput);
    dropZone.appendChild(previewWrapper);

    // When editing a driver with an existing image, show it inside the preview and hide the duplicate block
    const existingImg = form?.querySelector('img[src^="/image/"]');
    const existingBlock = existingImg?.closest('div');
    if (existingImg && existingBlock && !dropZone.contains(existingImg)) {
        previewImg.src = existingImg.src;
        previewWrapper.classList.remove('d-none');
        existingBlock.classList.add('d-none');
    }

    let currentObjectUrl = null;

    function revokeCurrentUrl() {
        if (currentObjectUrl) {
            URL.revokeObjectURL(currentObjectUrl);
            currentObjectUrl = null;
        }
    }

    function showPreview(file) {
        if (!file || !file.type.startsWith('image/')) {
            setFieldError(fileInput, 'El archivo seleccionado debe ser una imagen.');
            return;
        }
        revokeCurrentUrl();
        currentObjectUrl = URL.createObjectURL(file);
        previewImg.src = currentObjectUrl;
        previewWrapper.classList.remove('d-none');
        if (removeImageInput) removeImageInput.value = 'false';
        setFieldError(fileInput, '');
    }

    function clearImage() {
        revokeCurrentUrl();
        fileInput.value = '';
        previewImg.removeAttribute('src');
        previewWrapper.classList.add('d-none');
        if (removeImageInput) removeImageInput.value = 'true';
        setFieldError(fileInput, validateImageField(fileInput, !isDriverEdit));
    }

    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (file) {
            showPreview(file);
        } else if (!previewImg.getAttribute('src')) {
            clearImage();
        }
    });

    removeBtn.addEventListener('click', event => {
        event.stopPropagation();
        clearImage();
    });

    ['dragenter', 'dragover'].forEach(evt => {
        dropZone.addEventListener(evt, event => {
            event.preventDefault();
            dropZone.classList.add('border-primary', 'bg-white');
        });
    });

    ['dragleave', 'drop'].forEach(evt => {
        dropZone.addEventListener(evt, event => {
            event.preventDefault();
            dropZone.classList.remove('border-primary', 'bg-white');
        });
    });

    dropZone.addEventListener('drop', event => {
        const file = event.dataTransfer?.files?.[0];
        if (!file) return;

        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        showPreview(file);
    });

    form?.addEventListener('reset', () => {
        revokeCurrentUrl();
        previewImg.removeAttribute('src');
        previewWrapper.classList.add('d-none');
    });
}

function initImagePickers() {
    document.querySelectorAll('input[type="file"][accept*="image"]').forEach(initImagePicker);
}

//-------------- Init ----------------

document.addEventListener('DOMContentLoaded', () => {
    initInfiniteScroll();
    initDeleteDriver();
    initDeleteTrip();
    initDriverForm();
    initDriverNameLiveValidation();
    initLiveFormValidations();
    initImagePickers();
    initNewTripForm();
    initEditTrip();
});
