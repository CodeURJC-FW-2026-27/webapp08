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

//-------------- Init ----------------

document.addEventListener('DOMContentLoaded', () => {
    // Feature init functions are called here
});
