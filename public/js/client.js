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

// Shows a success message with a single accept button
function showSuccess(message, title) {
    return showModal({ title, message, cancelText: 'Aceptar' });
}

// Asks the user to confirm an action; resolves true if accepted
function confirmAction(message, confirmText = 'Aceptar', title = 'Confirmar') {
    return showModal({ title, message, confirmText, cancelText: 'Cancelar' });
}

//-------------- Server requests ----------------

// Minimum time (ms) the spinner stays visible, so the user sees it even when the server answers instantly
const FORM_MIN_LOADING_TIME = 500;
const SCROLL_MIN_LOADING_TIME = 800;

// Resolves after the given milliseconds
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Sends a request and returns the parsed JSON (or null); throws an Error with a user-facing message
async function fetchJson(url, method, body) {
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
}

// Sends a request to the server showing the global spinner (unless useSpinner is false) for at least minLoadingTime.
// Usage:
//   try {
//       const data = await apiRequest(url, { method: 'DELETE' });
//       ...
//   } catch (error) {
//       showError(error.message);
//   }
async function apiRequest(url, { method = 'GET', body = null, useSpinner = true, minLoadingTime = 0 } = {}) {
    if (useSpinner) showSpinner();

    try {
        const [data] = await Promise.all([fetchJson(url, method, body), wait(minLoadingTime)]);
        return data;
    } finally {
        if (useSpinner) hideSpinner();
    }
}

//-------------- DOM helpers ----------------

// Creates an element with the given classes and text
function createElement(tag, className = '', text = '') {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

// Creates a button that does not submit forms
function createButton(className, text) {
    const button = createElement('button', className, text);
    button.type = 'button';
    return button;
}

// Creates a hidden input with the given name and value
function createHiddenInput(name, value) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    return input;
}

//-------------- Infinite scroll ----------------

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
            // The grid has its own small spinner instead of the global one
            const data = await apiRequest('/api/drivers?' + params, { useSpinner: false, minLoadingTime: SCROLL_MIN_LOADING_TIME });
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

//-------------- Delete driver / trip ----------------

// Asks for confirmation and sends a DELETE request; resolves true if the element was deleted
async function confirmAndDelete(message, url) {
    if (!(await confirmAction(message, 'Eliminar'))) {
        return false;
    }
    try {
        await apiRequest(url, { method: 'DELETE' });
        return true;
    } catch (error) {
        showError(error.message);
        return false;
    }
}

// Deletes the driver from the detail page and goes back to the main page
function initDeleteDriver() {
    const button = document.getElementById('delete-driver-btn');
    if (!button) return;

    button.addEventListener('click', async () => {
        const { driverId, driverName } = button.dataset;
        const message = `¿Seguro que quieres eliminar a ${driverName}? Se borrarán también sus viajes.`;

        if (await confirmAndDelete(message, `/driver/${driverId}`)) {
            window.location.href = '/';
        }
    });
}

// Deletes a trip from the detail page and removes its card without reloading
function initDeleteTrip() {
    const tripsList = document.getElementById('trips-list');
    if (!tripsList) return;

    // Event delegation: one listener for every delete button, including trips added later
    tripsList.addEventListener('click', async event => {
        const button = event.target.closest('.delete-trip-btn');
        if (!button) return;

        const tripColumn = button.closest('[data-trip-id]');
        const { tripId, title } = tripColumn.dataset;
        const message = `¿Seguro que quieres eliminar el viaje "${title}"?`;

        if (await confirmAndDelete(message, `/driver/${tripsList.dataset.driverId}/trip/${tripId}`)) {
            tripColumn.remove();
            if (!tripsList.querySelector('[data-trip-id]')) {
                document.getElementById('no-trips').classList.remove('d-none');
            }
        }
    });
}

//-------------- Form Validation ----------------

// Milliseconds to wait after the user stops typing before running a server check
const REMOTE_CHECK_DELAY = 350;

// Shows or clears a Bootstrap validation error below a form field
function setFieldError(field, message) {
    if (!field) return;

    let feedback = field.parentElement.querySelector('.invalid-feedback');
    if (!feedback) {
        feedback = createElement('div', 'invalid-feedback');
        field.insertAdjacentElement('afterend', feedback);
    }

    field.classList.toggle('is-invalid', Boolean(message));
    field.classList.toggle('is-valid', !message);
    feedback.textContent = message || '';
}

// Clears Bootstrap validation classes when resetting a form
function resetFormValidation(form) {
    form.querySelectorAll('.is-invalid, .is-valid').forEach(element => {
        element.classList.remove('is-invalid', 'is-valid');
    });
    form.querySelectorAll('.invalid-feedback').forEach(element => {
        element.textContent = '';
    });
}

// True if a (hidden) input has a non-empty value; used to know if a form is in edit mode
function hasValue(field) {
    return Boolean(field?.value?.trim());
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

// Validates that an option of a select has been chosen
function validateSelectField(value, label) {
    return value ? '' : `Debes seleccionar ${label}.`;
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

// Validates image file inputs (optional when editing)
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

// Validates that the origin and the destination of a trip are different
function validateDifferentPlaces(origin, destination) {
    if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) {
        return 'El origen y el destino deben ser diferentes.';
    }
    return '';
}

// Checks via AJAX that no other driver uses this name (the driver being edited is excluded)
async function validateDriverNameAvailable(nameField, form) {
    const params = new URLSearchParams({ name: nameField.value.trim() });
    const driverId = form.elements.driverId?.value?.trim();
    if (driverId) params.set('excludeId', driverId);

    try {
        const data = await apiRequest(`/api/drivers/check-name?${params}`, { useSpinner: false });
        return data?.exists ? 'Ya existe un conductor con este nombre.' : '';
    } catch {
        return ''; // If the check fails, the server validates the name again on submit
    }
}

// Validation rules of each form, shared by the live validation and the validation on submit.
// validators: synchronous checks (field, form) => error message or ''.
// remoteValidators: asynchronous checks against the server, run only when the synchronous one passes.
const DRIVER_FORM_RULES = {
    validators: {
        DriverName: f => validateTextField(f.value, 'nombre', 3, 50),
        AutonomousComunity: f => validateSelectField(f.value, 'una comunidad autónoma'),
        Cartype: f => validateSelectField(f.value, 'un tipo de vehículo'),
        puntuation: f => validateNumberField(f.value, 'puntuación', { min: 0, max: 5 }),
        experience: f => validateNumberField(f.value, 'experiencia', { min: 0, integer: true }),
        AvailableSpots: f => validateNumberField(f.value, 'plazas disponibles', { min: 1, max: 8, integer: true }),
        image: (f, form) => validateImageField(f, !hasValue(form.elements.driverId))
    },
    remoteValidators: {
        DriverName: validateDriverNameAvailable
    }
};

const TRIP_FORM_RULES = {
    validators: {
        tripTitle: f => validateTextField(f.value, 'título', 3, 100),
        tripOrigin: f => validateTextField(f.value, 'origen', 3, 100),
        tripDestination: (f, form) => validateTextField(f.value, 'destino', 3, 100)
            || validateDifferentPlaces(form.elements.tripOrigin.value, f.value),
        tripDateTime: f => validateFutureDateField(f.value),
        tripPrice: f => validateNumberField(f.value, 'precio', { min: 0, max: 500 }),
        tripImage: (f, form) => validateImageField(f, !hasValue(form.elements.tripId))
    },
    remoteValidators: {}
};

// Validates every field of a form when it is submitted; resolves true if all of them are valid
async function validateForm(form, { validators, remoteValidators }) {
    let isValid = true;

    for (const [fieldName, validate] of Object.entries(validators)) {
        const field = form.elements[fieldName];
        if (!field) continue;

        let error = validate(field, form);
        if (!error && remoteValidators[fieldName]) {
            error = await remoteValidators[fieldName](field, form);
        }
        setFieldError(field, error);
        if (error) isValid = false;
    }
    return isValid;
}

// Validates each field of a form in real time while the user fills it in
function initLiveValidation(form, { validators, remoteValidators }) {
    Object.entries(validators).forEach(([fieldName, validate]) => {
        const field = form.elements[fieldName];
        if (!field) return;

        const remoteValidate = remoteValidators[fieldName];
        let timer = null;
        let lastCheck = 0;

        const eventName = field.tagName === 'SELECT' || field.type === 'file' ? 'change' : 'input';
        field.addEventListener(eventName, () => {
            clearTimeout(timer);

            const error = validate(field, form);
            if (error || !remoteValidate) {
                setFieldError(field, error);
                return;
            }

            // Debounced server check; only the answer to the latest check is shown
            timer = setTimeout(async () => {
                const check = ++lastCheck;
                const remoteError = await remoteValidate(field, form);
                if (check === lastCheck) setFieldError(field, remoteError);
            }, REMOTE_CHECK_DELAY);
        });
    });
}

//------------ Form submission -------------

// Validates a form (live and on submit) and sends it via AJAX; onSuccess receives the server response
function initAjaxForm(form, rules, onSuccess) {
    initLiveValidation(form, rules);

    form.addEventListener('submit', async event => {
        event.preventDefault();

        if (!(await validateForm(form, rules))) {
            return;
        }

        let data;
        try {
            data = await apiRequest(form.action, { method: 'POST', body: new FormData(form), minLoadingTime: FORM_MIN_LOADING_TIME });
        } catch (error) {
            showError(error.message);
            return;
        }
        await onSuccess(data);
    });
}

// Submits the create/edit driver form via AJAX and redirects to the detail page on success
function initDriverForm() {
    const form = document.getElementById('driver-form');
    if (!form) return;

    const isEdit = hasValue(form.elements.driverId);

    initAjaxForm(form, DRIVER_FORM_RULES, async data => {
        if (isEdit) {
            await showSuccess('El conductor ha sido actualizado con éxito.', 'Conductor actualizado');
        } else {
            await showSuccess('El conductor ha sido añadido con éxito.', 'Conductor creado');
        }
        window.location.href = data.redirectUrl;
    });
}
//------------ Trips -------------

// Creates a paragraph with a bold label followed by a value (text or element)
function createLabeledParagraph(label, value, className = 'mb-1') {
    const paragraph = createElement('p', className);
    paragraph.append(createElement('strong', '', label), ' ', value);
    return paragraph;
}

// Builds a trip card with the same markup and data-* attributes as the cards rendered in detail.html
function createTripCard(trip) {
    const column = createElement('div', 'col d-flex');
    Object.assign(column.dataset, {
        tripId: trip._id,
        title: trip.title,
        origin: trip.origin,
        destination: trip.destination,
        dateHour: trip.dateHour,
        price: trip.price,
        intercommunity: trip.intercommunity ? 'true' : '',
        image: trip.image || ''
    });

    const intercommunity = trip.intercommunity ? createElement('span', 'badge-intercomunitary', 'Sí') : 'No';

    const info = createElement('div');
    if (trip.image) {
        const image = createElement('img', 'card-img-top rounded mb-3');
        image.src = `/image/${trip.image}`;
        image.alt = trip.title;
        image.style.height = '150px';
        image.style.objectFit = 'cover';
        info.append(image);
    }

    info.append(
        image,
        createElement('h3', 'mb-3', trip.title),
        createLabeledParagraph('Origen:', trip.origin),
        createLabeledParagraph('Destino:', trip.destination),
        createLabeledParagraph('Fecha y hora:', trip.dateHour),
        createLabeledParagraph('Precio:', `${trip.price}€`),
        createLabeledParagraph('Intercomunitario:', intercommunity, 'mb-3')
    );

    const buttons = createElement('div', 'd-flex justify-content-center gap-2');
    buttons.append(
        createButton('btn btn-success px-3 edit-trip-btn', 'Editar'),
        createButton('btn btn-danger px-3 delete-trip-btn', 'Eliminar')
    );

    const article = createElement('article', 'card h-100 w-100 p-4 text-center d-flex flex-column justify-content-between');
    article.append(info, buttons);
    column.append(article);
    return column;
}

// Submits the new trip form via AJAX, appends the new card to the list and resets the form
function initNewTripForm() {
    const form = document.getElementById('new-trip-form');
    const tripsList = document.getElementById('trips-list');
    if (!form || !tripsList) return;

    initAjaxForm(form, TRIP_FORM_RULES, async data => {
        document.getElementById('no-trips')?.classList.add('d-none');
        tripsList.appendChild(createTripCard(data.trip));

        form.reset();
        resetFormValidation(form);
        await showSuccess('El viaje ha sido añadido con éxito.', 'Viaje creado');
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

// Adds a suffix to every id (and to the labels pointing to them) so a copied form does not repeat ids
function makeIdsUnique(root, suffix) {
    root.querySelectorAll('[id]').forEach(element => {
        element.id = `${element.id}-${suffix}`;
    });
    root.querySelectorAll('label[for]').forEach(label => {
        label.htmlFor = `${label.htmlFor}-${suffix}`;
    });
}

// Replaces a trip card with a copy of the new trip form, filled with the trip data
function openTripEditor(tripColumn, formTemplate) {
    const article = tripColumn.querySelector('article');
    const trip = tripColumn.dataset;

    const form = formTemplate.cloneNode(true);
    makeIdsUnique(form, trip.tripId);
    form.append(
        createHiddenInput('tripId', trip.tripId),
        createHiddenInput('oldImage', trip.image),
        createHiddenInput('removeImage', 'false')
    );

    const fields = form.elements;
    fields.tripTitle.value = trip.title;
    fields.tripOrigin.value = trip.origin;
    fields.tripDestination.value = trip.destination;
    fields.tripDateTime.value = toDateTimeLocal(trip.dateHour);
    fields.tripPrice.value = trip.price;
    fields.isIntercommunity.checked = trip.intercommunity === 'true';

    // The image is optional when editing: the current one is kept unless a new one is chosen
    fields.tripImage.required = false;
    fields.tripImage.dataset.currentImage = trip.image;

    const editor = createElement('div', 'card h-100 w-100 p-4 border bg-white rounded');
    editor.append(createElement('h3', 'text-center mb-3 text-dark', 'Editar viaje'), form);

    // The "Cancelar" link of the new trip form becomes a button that restores the card
    const cancelButton = createButton('btn btn-outline-dark', 'Cancelar');
    cancelButton.addEventListener('click', () => {
        editor.remove();
        article.classList.remove('d-none');
    });
    form.querySelector('a').replaceWith(cancelButton);

    article.classList.add('d-none');
    tripColumn.appendChild(editor);

    // Same image picker and validations as the new trip form
    initImagePicker(fields.tripImage);
    initAjaxForm(form, TRIP_FORM_RULES, async data => {
        tripColumn.replaceWith(createTripCard(data.trip));
        await showSuccess('El viaje ha sido actualizado con éxito.', 'Viaje actualizado');
    });
}

// Opens the inline editor when the "Editar" button of a trip is clicked.
// Must run before initImagePickers: it keeps a clean copy of the new trip form to build the edit forms.
function initEditTrip() {
    const tripsList = document.getElementById('trips-list');
    const newTripForm = document.getElementById('new-trip-form');
    if (!tripsList || !newTripForm) return;

    const formTemplate = newTripForm.cloneNode(true);
    formTemplate.removeAttribute('id');

    // Event delegation: works for initial trips and newly added trips
    tripsList.addEventListener('click', event => {
        const editButton = event.target.closest('.edit-trip-btn');
        if (editButton) {
            openTripEditor(editButton.closest('[data-trip-id]'), formTemplate);
        }
    });
}

//-------------- Image Picker Component ----------------

// Enhances an image file input with drag & drop, preview and a remove button.
// data-current-image on the input: image the element already has, shown until a new one is chosen.
// If the form has a "removeImage" hidden input, that current image can also be removed.
function initImagePicker(fileInput) {
    if (!fileInput || fileInput.dataset.pickerReady) return;
    fileInput.dataset.pickerReady = 'true';

    const form = fileInput.closest('form');
    const removeImageInput = form?.elements?.removeImage || null;
    const currentImage = fileInput.dataset.currentImage;
    const currentImageUrl = currentImage ? `/image/${currentImage}` : null;
    let currentImageRemoved = false;
    let objectUrl = null;

    const dropZone = createElement('div', 'image-drop-zone border border-secondary border-dashed rounded p-3 text-center bg-light');
    dropZone.style.cursor = 'pointer';

    const hint = createElement('p', 'small text-muted mb-2', 'Arrastra y suelta una imagen aquí o haz clic para seleccionarla');
    const previewWrapper = createElement('div', 'image-preview mt-2 d-none');

    const previewImg = createElement('img', 'img-thumbnail d-block mx-auto mb-2');
    previewImg.alt = 'Vista previa de la imagen';
    previewImg.style.maxWidth = '200px';

    const removeBtn = createButton('btn btn-sm btn-outline-danger', 'Quitar imagen');
    previewWrapper.append(previewImg, removeBtn);

    fileInput.parentNode.insertBefore(dropZone, fileInput);
    dropZone.append(hint, fileInput, previewWrapper);

    function revokeObjectUrl() {
        if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
            objectUrl = null;
        }
    }

    function showPreview(src, canRemove) {
        previewImg.src = src;
        removeBtn.classList.toggle('d-none', !canRemove);
        previewWrapper.classList.remove('d-none');
    }

    function hidePreview() {
        previewImg.removeAttribute('src');
        previewWrapper.classList.add('d-none');
    }

    // Shows the selected file or, if there is none, the current image (unless it was removed)
    function updatePreview() {
        revokeObjectUrl();
        const file = fileInput.files?.[0];

        if (file) {
            if (file.type.startsWith('image/')) {
                objectUrl = URL.createObjectURL(file);
                showPreview(objectUrl, true);
            } else {
                hidePreview(); // The validator shows the error below the field
            }
        } else if (currentImageUrl && !currentImageRemoved) {
            showPreview(currentImageUrl, Boolean(removeImageInput));
        } else {
            hidePreview();
        }
    }

    // Notifies a programmatic change, so the preview and the live validation are updated
    function notifyChange() {
        fileInput.dispatchEvent(new Event('change'));
    }

    fileInput.addEventListener('change', updatePreview);

    // First discards the newly selected file; if there is none, removes the current image
    removeBtn.addEventListener('click', () => {
        if (fileInput.files?.length) {
            fileInput.value = '';
        } else if (removeImageInput) {
            currentImageRemoved = true;
            removeImageInput.value = 'true';
        }
        notifyChange();
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, event => {
            event.preventDefault();
            dropZone.classList.add('border-primary', 'bg-white');
        });
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, event => {
            event.preventDefault();
            dropZone.classList.remove('border-primary', 'bg-white');
        });
    });

    dropZone.addEventListener('drop', event => {
        const file = event.dataTransfer?.files?.[0];
        if (!file) return;

        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        fileInput.files = dataTransfer.files;
        notifyChange();
    });

    // The reset event fires before the fields are cleared, so the preview is updated afterwards
    form?.addEventListener('reset', () => {
        currentImageRemoved = false;
        if (removeImageInput) removeImageInput.value = 'false';
        setTimeout(updatePreview);
    });

    updatePreview();
}

function initImagePickers() {
    document.querySelectorAll('input[type="file"][accept*="image"]').forEach(initImagePicker);
}

//-------------- Init ----------------

document.addEventListener('DOMContentLoaded', () => {
    initEditTrip(); // First: it copies the new trip form before the image picker changes it
    initInfiniteScroll();
    initDeleteDriver();
    initDeleteTrip();
    initImagePickers();
    initDriverForm();
    initNewTripForm();
});
