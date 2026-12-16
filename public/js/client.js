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

//------------ Create / Edit driver -------------

// Submits the create/edit driver form via AJAX, showing a spinner and handling errors in a modal
function initDriverForm() {
    const form = document.getElementById('driver-form');
    if (!form) return;

    form.addEventListener('submit', async event => {
        event.preventDefault();

        //hook for client-side validation 
        if (typeof validateDriverForm === 'function' && !validateDriverForm(form)) {
            return;
        }

        const formData = new FormData(form);
        showSpinner();

        try {
            const [data] = await Promise.all([
                apiRequest(form.action, {
                    method: 'POST',
                    body: formData,
                    useSpinner: false
                }),
                wait(500)
            ]);
            window.location.href = data.redirectUrl;
        } catch (error) {
            showError(error.message);
        } finally {
            hideSpinner();
        }
    });
}



//-------------- Init ----------------

document.addEventListener('DOMContentLoaded', () => {
    initInfiniteScroll();
    initDeleteDriver();
    initDeleteTrip();
    initDriverForm();
});
